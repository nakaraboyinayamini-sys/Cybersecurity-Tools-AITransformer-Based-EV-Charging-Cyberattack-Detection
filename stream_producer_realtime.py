import asyncio, json, random
from aiokafka import AIOKafkaProducer

BOOTSTRAP = "localhost:9092"
TOPIC = "ev.telemetry.raw"

async def main():
    producer = AIOKafkaProducer(
        bootstrap_servers=BOOTSTRAP,
        value_serializer=lambda v: json.dumps(v).encode("utf-8"),
    )
    await producer.start()
    print("producer started, streaming to", TOPIC)
    try:
        i = 0
        while True:
            i += 1
            attack = random.random() < 0.15
            msg = {
                "tenant_id": "tenant-default",
                "charging_station_id": random.choice(["EV-CS-01","EV-CS-02","EV-CS-03","EV-CS-04"]),
                "voltage": 230 + random.uniform(-2, 2),
                "current": 32.0, "power": 7.4, "energy_consumed": 15.0, "charging_duration": 30.0,
                "network_packet_count": random.randint(15000, 40000) if attack else random.randint(150, 350),
                "request_frequency": random.uniform(120, 400) if attack else random.uniform(1, 5),
                "response_time": random.uniform(250, 600) if attack else random.uniform(30, 70),
                "authentication_status": 1, "command_frequency": 5.0,
                "data_integrity_score": random.uniform(0.4, 0.7) if attack else 0.99,
                "protocol_message_type": "OCPP_MeterValues",
                "session_status": "Active",
                "attack_label": "NORMAL",
            }
            await producer.send_and_wait(TOPIC, msg)
            if i % 10 == 0:
                print(f"sent {i} msgs (last station={msg['charging_station_id']} attack_like={attack})")
            await asyncio.sleep(1)
    finally:
        await producer.stop()

asyncio.run(main())
