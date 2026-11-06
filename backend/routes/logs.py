"""
Security Event Log Endpoints and CSV Export — Multi-tenant
"""

import io
import csv
from typing import Optional
from fastapi import APIRouter, Depends
from fastapi.responses import Response
from backend import database
from backend.deps import CurrentTenant

router = APIRouter(prefix="/api/logs", tags=["logs"])


@router.get("")
async def get_logs(
    tenant: CurrentTenant,
    limit: int = 100,
    search: Optional[str] = None,
    severity: Optional[str] = None,
    station_id: Optional[str] = None,
):
    """Query security logs with full-text search, severity and station filtering (tenant-scoped)."""
    logs = database.get_security_logs(
        limit=limit,
        search=search,
        severity=severity,
        station_id=station_id,
        tenant_id=tenant.id,
    )
    return {
        "status": "success",
        "total": len(logs),
        "data": logs,
        "tenant_id": tenant.id,
    }


@router.get("/export-csv")
async def export_logs_as_csv(
    tenant: CurrentTenant,
):
    """Export all security logs for the current tenant to downloadable CSV format."""
    logs = database.get_security_logs(limit=2000, tenant_id=tenant.id)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Log ID", "Timestamp", "Tenant ID", "Station ID", "Event Type",
        "Transformer Prediction", "Confidence (%)", "Severity", "Status", "Details"
    ])

    for row in logs:
        writer.writerow([
            row.get("id"),
            row.get("timestamp"),
            row.get("tenant_id"),
            row.get("station_id"),
            row.get("event_type"),
            row.get("prediction"),
            row.get("confidence"),
            row.get("severity"),
            row.get("status"),
            row.get("details"),
        ])

    csv_data = output.getvalue()
    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=ev_security_event_log_{tenant.id}.csv"},
    )


@router.delete("/clear")
async def clear_logs(
    tenant: CurrentTenant,
):
    """Clear all security events and reset stations to normal for the current tenant."""
    database.clear_security_logs(tenant_id=tenant.id)
    return {
        "status": "success",
        "message": "Security logs cleared successfully for tenant.",
        "tenant_id": tenant.id,
    }
