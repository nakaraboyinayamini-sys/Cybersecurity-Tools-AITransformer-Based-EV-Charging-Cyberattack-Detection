"""
NEXUS GUARD v2.0 — Enterprise Database Layer
Multi-tenant aware async SQLAlchemy + legacy SQLite compatibility.
All queries are filtered by tenant_id for data isolation.
"""

import os
import sqlite3
import json
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any, AsyncGenerator
from contextlib import asynccontextmanager

from sqlalchemy.ext.asyncio import (
    AsyncSession, create_async_engine, async_sessionmaker, AsyncEngine
)
from sqlalchemy import select, text

from backend.config import DB_PATH, STATIONS
from backend.models_db import (
    Base, Tenant, User, Station, Alert, TelemetryRecord, AuditLog, ApiKey, SecurityLog
)


# ---------------------------------------------------------------------------
# Engine & Session Factory
# ---------------------------------------------------------------------------

def _get_database_url() -> str:
    url = os.getenv("DATABASE_URL")
    if url:
        return url
    return f"sqlite+aiosqlite:///{DB_PATH}"


DATABASE_URL = _get_database_url()
IS_POSTGRES = DATABASE_URL.startswith("postgresql")
IS_SQLITE = DATABASE_URL.startswith("sqlite")

engine: Optional[AsyncEngine] = None
async_session_factory: Optional[async_sessionmaker[AsyncSession]] = None


def init_engine() -> None:
    global engine, async_session_factory
    connect_args: Dict[str, Any] = {}
    if IS_SQLITE:
        connect_args = {"check_same_thread": False}
    engine = create_async_engine(
        DATABASE_URL,
        echo=False,
        pool_pre_ping=True,
        connect_args=connect_args,
    )
    async_session_factory = async_sessionmaker(
        engine, expire_on_commit=False, class_=AsyncSession
    )


@asynccontextmanager
async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    if async_session_factory is None:
        init_engine()
    assert async_session_factory is not None
    async with async_session_factory() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """Create tables and seed default tenant + stations (multi-tenant safe)."""
    init_engine()
    assert engine is not None
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with get_db_session() as session:
        # Default tenant — use scalars().first() to avoid MultipleResultsFound
        result = await session.execute(select(Tenant).where(Tenant.slug == "default"))
        tenant = result.scalars().first()
        if not tenant:
            tenant = Tenant(
                id="tenant-default",
                name="Default Charging Network",
                slug="default",
                plan="enterprise",
                is_active=True,
            )
            session.add(tenant)
            await session.flush()

        # Seed stations if none exist for this tenant
        result = await session.execute(select(Station).where(Station.tenant_id == tenant.id))
        existing = result.scalars().first()
        if existing is None:
            now = datetime.now(timezone.utc)
            for idx, s in enumerate(STATIONS):
                station = Station(
                    id=s["id"],
                    tenant_id=tenant.id,
                    name=s["name"],
                    station_type=s["type"],
                    max_power=s["max_power"],
                    current_power=round(22.0 + idx * 8.5, 1),
                    current_voltage=230.5 if "AC" in s["type"] else 398.2,
                    current_current=round(32.0 + idx * 4.2, 1),
                    status="NORMAL",
                    active_sessions=1 if idx % 2 == 0 else 2,
                    total_energy_kwh=round(145.2 + idx * 37.8, 1),
                    network_packets_total=1200 + idx * 350,
                    last_attack_type="NONE",
                    updated_at=now,
                )
                session.add(station)
            await session.commit()

    print(f"[Database] Initialized. URL: {DATABASE_URL.split('@')[-1] if '@' in DATABASE_URL else DATABASE_URL}")


async def get_engine() -> AsyncEngine:
    if engine is None:
        init_engine()
    assert engine is not None
    return engine


# ---------------------------------------------------------------------------
# Legacy raw sqlite3 compatibility (multi-tenant aware)
# ---------------------------------------------------------------------------

DEFAULT_TENANT_ID = "tenant-default"


def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def init_db_legacy() -> None:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS stations (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'tenant-default',
        name TEXT NOT NULL,
        station_type TEXT NOT NULL,
        max_power REAL NOT NULL,
        current_power REAL DEFAULT 0.0,
        current_voltage REAL DEFAULT 230.0,
        current_current REAL DEFAULT 0.0,
        status TEXT DEFAULT 'NORMAL',
        active_sessions INTEGER DEFAULT 1,
        total_energy_kwh REAL DEFAULT 120.5,
        network_packets_total INTEGER DEFAULT 1540,
        last_attack_type TEXT DEFAULT 'NONE',
        updated_at TEXT NOT NULL
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS telemetry_records (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tenant_id TEXT NOT NULL DEFAULT 'tenant-default',
        station_id TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        ev_id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        voltage REAL NOT NULL,
        current REAL NOT NULL,
        power REAL NOT NULL,
        energy_consumed REAL NOT NULL,
        charging_duration REAL NOT NULL,
        network_packet_count INTEGER NOT NULL,
        request_frequency REAL NOT NULL,
        response_time REAL NOT NULL,
        authentication_status INTEGER NOT NULL,
        command_frequency REAL NOT NULL,
        data_integrity_score REAL NOT NULL,
        ip_device_identifier TEXT NOT NULL,
        protocol_message_type TEXT NOT NULL,
        session_status TEXT NOT NULL,
        attack_label TEXT NOT NULL,
        label_idx INTEGER NOT NULL DEFAULT 0,
        predicted_attack TEXT,
        confidence REAL,
        features_json TEXT,
        created_at TEXT NOT NULL
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL DEFAULT 'tenant-default',
        timestamp TEXT NOT NULL,
        station_id TEXT NOT NULL,
        detected_attack_type TEXT NOT NULL,
        confidence_score REAL NOT NULL,
        severity TEXT NOT NULL,
        triggered_features TEXT NOT NULL,
        recommended_response TEXT NOT NULL,
        status TEXT DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL
    )
    """)
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS security_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tenant_id TEXT NOT NULL DEFAULT 'tenant-default',
        station_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        prediction TEXT NOT NULL,
        confidence REAL NOT NULL,
        severity TEXT NOT NULL,
        status TEXT NOT NULL,
        details TEXT,
        timestamp TEXT NOT NULL
    )
    """)
    conn.commit()

    cursor.execute("SELECT COUNT(*) as count FROM stations WHERE tenant_id = ?", (DEFAULT_TENANT_ID,))
    if cursor.fetchone()["count"] == 0:
        now = datetime.now(timezone.utc).isoformat()
        for idx, s in enumerate(STATIONS):
            cursor.execute(
                """
                INSERT INTO stations (
                    id, tenant_id, name, station_type, max_power, current_power,
                    current_voltage, current_current, status, active_sessions,
                    total_energy_kwh, network_packets_total, last_attack_type, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    s["id"], DEFAULT_TENANT_ID, s["name"], s["type"], s["max_power"],
                    round(22.0 + idx * 8.5, 1),
                    230.5 if "AC" in s["type"] else 398.2,
                    round(32.0 + idx * 4.2, 1),
                    "NORMAL",
                    1 if idx % 2 == 0 else 2,
                    round(145.2 + idx * 37.8, 1),
                    1200 + idx * 350,
                    "NONE",
                    now,
                ),
            )
        conn.commit()

    conn.close()


# --- Tenant-scoped station helpers ---

def get_all_stations(tenant_id: str = DEFAULT_TENANT_ID) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM stations WHERE tenant_id = ? ORDER BY id ASC", (tenant_id,)
    )
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def get_station_by_id(station_id: str, tenant_id: str = DEFAULT_TENANT_ID) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        "SELECT * FROM stations WHERE id = ? AND tenant_id = ?",
        (station_id, tenant_id),
    )
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None


def update_station_status(
    station_id: str,
    status: str,
    last_attack: str,
    current_power: float,
    current_voltage: float,
    current_current: float,
    packets_delta: int = 10,
    tenant_id: str = DEFAULT_TENANT_ID,
) -> None:
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc)
    cursor.execute(
        """
        UPDATE stations
        SET status = ?,
            last_attack_type = ?,
            current_power = ?,
            current_voltage = ?,
            current_current = ?,
            network_packets_total = network_packets_total + ?,
            updated_at = ?
        WHERE id = ? AND tenant_id = ?
        """,
        (status, last_attack, current_power, current_voltage, current_current,
         packets_delta, now, station_id, tenant_id),
    )
    conn.commit()
    conn.close()


def insert_telemetry_record(record: Dict[str, Any], tenant_id: str = DEFAULT_TENANT_ID) -> int:
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc)
    rec_ts = record.get("timestamp")
    if rec_ts:
        try:
            rec_ts = datetime.fromisoformat(rec_ts.replace("Z", "+00:00"))
        except Exception:
            rec_ts = now
    else:
        rec_ts = now

    columns = (
        "timestamp, station_id, tenant_id, ev_id, session_id, "
        "voltage, current, power, energy_consumed, charging_duration, "
        "network_packet_count, request_frequency, response_time, "
        "authentication_status, command_frequency, data_integrity_score, "
        "ip_device_identifier, protocol_message_type, session_status, "
        "attack_label, label_idx, predicted_attack, confidence, "
        "features_json, created_at"
    )
    placeholders = ", ".join(["?"] * 25)

    values = (
        rec_ts,
        record.get("charging_station_id", record.get("station_id", "EV-CS-01")),
        tenant_id,
        record.get("ev_id", "EV-1001"),
        record.get("session_id", "SES-001"),
        record.get("voltage", 230.0),
        record.get("current", 32.0),
        record.get("power", 7.4),
        record.get("energy_consumed", 15.0),
        record.get("charging_duration", 45.0),
        record.get("network_packet_count", 150),
        record.get("request_frequency", 2.0),
        record.get("response_time", 40.0),
        record.get("authentication_status", 1),
        record.get("command_frequency", 5.0),
        record.get("data_integrity_score", 0.99),
        record.get("ip_device_identifier", "192.168.1.10"),
        record.get("protocol_message_type", "OCPP_MeterValues"),
        record.get("session_status", "Active"),
        record.get("attack_label", "NORMAL"),
        record.get("label_idx", 0),
        record.get("predicted_attack", "NORMAL"),
        record.get("confidence", 98.0),
        json.dumps(record.get("features", {})),
        now,
    )

    cursor.execute(
        f"INSERT INTO telemetry_records ({columns}) VALUES ({placeholders})",
        values,
    )
    record_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return record_id


def insert_alert(alert: Dict[str, Any], tenant_id: str = DEFAULT_TENANT_ID) -> str:
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc)
    rec_ts = alert.get("timestamp")
    if rec_ts:
        try:
            rec_ts = datetime.fromisoformat(rec_ts.replace("Z", "+00:00"))
        except Exception:
            rec_ts = now
    else:
        rec_ts = now
    cursor.execute(
        """
        INSERT INTO alerts (
            id, timestamp, tenant_id, station_id, detected_attack_type,
            confidence_score, severity, triggered_features, recommended_response,
            status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            alert["id"],
            rec_ts,
            tenant_id,
            alert["station_id"],
            alert["detected_attack_type"],
            alert["confidence_score"],
            alert["severity"],
            alert["triggered_features"],
            alert["recommended_response"],
            alert.get("status", "ACTIVE"),
            now,
        ),
    )
    conn.commit()
    conn.close()
    return alert["id"]


def insert_security_log(
    station_id: str,
    event_type: str,
    prediction: str,
    confidence: float,
    severity: str,
    status: str = "LOGGED",
    details: str = "",
    tenant_id: str = DEFAULT_TENANT_ID,
) -> int:
    conn = get_db_connection()
    cursor = conn.cursor()
    now = datetime.now(timezone.utc)
    cursor.execute(
        """
        INSERT INTO security_logs (
            timestamp, tenant_id, station_id, event_type, prediction, confidence,
            severity, status, details
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (now, tenant_id, station_id, event_type, prediction, confidence, severity, status, details),
    )
    log_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return log_id


def get_alerts(
    limit: int = 50,
    severity: Optional[str] = None,
    station_id: Optional[str] = None,
    tenant_id: str = DEFAULT_TENANT_ID,
) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM alerts WHERE tenant_id = ?"
    params: List[Any] = [tenant_id]
    conditions: List[str] = []
    if severity and severity.upper() != "ALL":
        conditions.append("severity = ?")
        params.append(severity.upper())
    if station_id and station_id.upper() != "ALL":
        conditions.append("station_id = ?")
        params.append(station_id.upper())
    if conditions:
        query += " AND " + " AND ".join(conditions)
    query += " ORDER BY timestamp DESC LIMIT ?"
    params.append(limit)
    cursor.execute(query, params)
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def get_security_logs(
    limit: int = 100,
    search: Optional[str] = None,
    severity: Optional[str] = None,
    station_id: Optional[str] = None,
    tenant_id: str = DEFAULT_TENANT_ID,
) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    cursor = conn.cursor()
    query = "SELECT * FROM security_logs WHERE tenant_id = ?"
    params: List[Any] = [tenant_id]
    conditions: List[str] = []
    if search:
        search_pattern = f"%{search}%"
        conditions.append(
            "(station_id LIKE ? OR event_type LIKE ? OR prediction LIKE ? OR details LIKE ?)"
        )
        params.extend([search_pattern, search_pattern, search_pattern, search_pattern])
    if severity and severity.upper() != "ALL":
        conditions.append("severity = ?")
        params.append(severity.upper())
    if station_id and station_id.upper() != "ALL":
        conditions.append("station_id = ?")
        params.append(station_id.upper())
    if conditions:
        query += " AND " + " AND ".join(conditions)
    query += " ORDER BY timestamp DESC LIMIT ?"
    params.append(limit)
    cursor.execute(query, params)
    rows = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def clear_security_logs(tenant_id: str = DEFAULT_TENANT_ID) -> None:
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM security_logs WHERE tenant_id = ?", (tenant_id,))
    cursor.execute("DELETE FROM alerts WHERE tenant_id = ?", (tenant_id,))
    cursor.execute(
        "UPDATE stations SET status = 'NORMAL', last_attack_type = 'NONE' WHERE tenant_id = ?",
        (tenant_id,),
    )
    conn.commit()
    conn.close()
