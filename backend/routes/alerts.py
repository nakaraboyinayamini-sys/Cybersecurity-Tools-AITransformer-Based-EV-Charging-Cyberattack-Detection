"""
Intrusion Alerts API Endpoints — Multi-tenant
"""

from typing import Optional
from fastapi import APIRouter, Depends
from backend import database
from backend.deps import CurrentTenant

router = APIRouter(prefix="/api/alerts", tags=["alerts"])


@router.get("")
async def get_alerts_list(
    tenant: CurrentTenant,
    limit: int = 50,
    severity: Optional[str] = None,
    station_id: Optional[str] = None,
):
    """Retrieve security alerts filtered by severity and station ID (tenant-scoped)."""
    alerts = database.get_alerts(
        limit=limit, severity=severity, station_id=station_id, tenant_id=tenant.id
    )
    return {
        "status": "success",
        "total": len(alerts),
        "data": alerts,
        "tenant_id": tenant.id,
    }


@router.delete("/clear")
async def clear_all_alerts(
    tenant: CurrentTenant,
):
    """Clear all alerts and reset station threat statuses for the current tenant."""
    database.clear_security_logs(tenant_id=tenant.id)
    return {
        "status": "success",
        "message": "All intrusion alerts and security logs cleared for tenant.",
        "tenant_id": tenant.id,
    }
