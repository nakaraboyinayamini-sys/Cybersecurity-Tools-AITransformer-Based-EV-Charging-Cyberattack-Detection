"""
Charging Station Status and Detail Endpoints — Multi-tenant
"""

from fastapi import APIRouter, HTTPException, Depends
from backend import database
from backend.deps import CurrentTenant

router = APIRouter(prefix="/api/stations", tags=["stations"])


@router.get("")
async def list_stations(
    tenant: CurrentTenant,
):
    """List all charging stations for the current tenant with real-time statuses."""
    tid = tenant.id
    stations = database.get_all_stations(tenant_id=tid)
    alerts = database.get_alerts(limit=100, tenant_id=tid)
    for st in stations:
        st_alerts = [a for a in alerts if a["station_id"] == st["id"]]
        st["active_alerts_count"] = len(st_alerts)
        st["recent_alert"] = st_alerts[0] if st_alerts else None
    return {
        "status": "success",
        "data": stations,
        "tenant_id": tid,
    }


@router.get("/{station_id}")
async def get_station_detail(
    station_id: str,
    tenant: CurrentTenant,
):
    """Retrieve in-depth telemetry, session history, and alert trail for a specific station (tenant-scoped)."""
    tid = tenant.id
    station = database.get_station_by_id(station_id.upper(), tenant_id=tid)
    if not station:
        raise HTTPException(status_code=404, detail="Station not found")

    station_alerts = database.get_alerts(limit=20, station_id=station_id.upper(), tenant_id=tid)
    station_logs = database.get_security_logs(limit=25, station_id=station_id.upper(), tenant_id=tid)

    return {
        "status": "success",
        "data": {
            "station": station,
            "alerts": station_alerts,
            "recent_logs": station_logs,
        },
        "tenant_id": tid,
    }
