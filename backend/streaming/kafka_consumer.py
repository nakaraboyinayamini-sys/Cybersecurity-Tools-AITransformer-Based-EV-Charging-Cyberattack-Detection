"""
NEXUS GUARD v2.0 — Kafka/Redpanda Streaming Consumer
Consumes OCPP telemetry events from Kafka topics and runs them through the
inference pipeline. Results are broadcast via WebSocket to connected SOC clients.
"""

import asyncio
import json
import os
import logging
from typing import Optional, Set, Callable
from aiokafka import AIOKafkaConsumer

from backend.pipeline.inference import get_inference_pipeline
from backend import database

logger = logging.getLogger("nexusguard.streaming")

KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
KAFKA_TOPIC_TELEMETRY = os.getenv("KAFKA_TOPIC_TELEMETRY", "ev.telemetry.raw")
KAFKA_CONSUMER_GROUP = os.getenv("KAFKA_CONSUMER_GROUP", "nexusguard-inference")


class TelemetryStreamConsumer:
    """
    Async Kafka consumer that reads raw telemetry messages, runs inference,
    and triggers alert callbacks for WebSocket broadcast.
    """

    def __init__(self, on_alert: Optional[Callable] = None):
        self.bootstrap_servers = KAFKA_BOOTSTRAP_SERVERS
        self.topic = KAFKA_TOPIC_TELEMETRY
        self.group_id = KAFKA_CONSUMER_GROUP
        self.consumer: Optional[AIOKafkaConsumer] = None
        self._running = False
        self._task: Optional[asyncio.Task] = None
        self.on_alert = on_alert  # Callback: (alert_dict) -> None
        self.pipeline = get_inference_pipeline()

    async def start(self):
        """Start consuming from Kafka in the background."""
        if self._running:
            return
        self._running = True
        self.consumer = AIOKafkaConsumer(
            self.topic,
            bootstrap_servers=self.bootstrap_servers,
            group_id=self.group_id,
            auto_offset_reset="latest",
            enable_auto_commit=True,
            value_deserializer=lambda m: json.loads(m.decode("utf-8")),
        )
        await self.consumer.start()
        self._task = asyncio.create_task(self._consume_loop())
        logger.info(f"Kafka consumer started: {self.bootstrap_servers} -> {self.topic}")

    async def stop(self):
        """Stop the consumer gracefully."""
        self._running = False
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
        if self.consumer:
            await self.consumer.stop()
        logger.info("Kafka consumer stopped.")

    async def _consume_loop(self):
        try:
            async for msg in self.consumer:
                if not self._running:
                    break
                try:
                    await self._process_message(msg.value)
                except Exception as e:
                    logger.error(f"Error processing Kafka message: {e}")
        except asyncio.CancelledError:
            logger.info("Kafka consume loop cancelled.")
        except Exception as e:
            logger.error(f"Kafka consumer loop error: {e}")

    async def _process_message(self, raw: dict):
        """Process a single telemetry message from Kafka."""
        tenant_id = raw.get("tenant_id", "tenant-default")
        station_id = raw.get("charging_station_id", raw.get("station_id", "EV-CS-01"))

        # Run through inference pipeline
        result = self.pipeline.process_telemetry(
            raw_record=raw,
            persist=True,
            tenant_id=tenant_id,
        )

        # If an alert was generated, notify WebSocket subscribers
        alert = result.get("alert")
        if alert and self.on_alert:
            await self.on_alert(alert)

        logger.info(
            f"Processed telemetry: station={station_id} "
            f"prediction={result['prediction']} "
            f"confidence={result['confidence']}% "
            f"tenant={tenant_id}"
        )


# Global consumer instance
_consumer: Optional[TelemetryStreamConsumer] = None


def get_stream_consumer() -> TelemetryStreamConsumer:
    global _consumer
    if _consumer is None:
        _consumer = TelemetryStreamConsumer()
    return _consumer
