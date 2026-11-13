"""
AI assistance endpoints (Groq LLM integration) - alert/detection explanations.
"""

from typing import Any, Dict, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.deps import CurrentTenant
from backend.services.groq_ai import explain_detection

router = APIRouter(prefix="/api/ai", tags=["ai"])


class ExplainRequest(BaseModel):
    # Accept flexible alert/log context from frontend
    alert_id: Optional[str] = None
    station_id: Optional[str] = None
    prediction: Optional[str] = Field(default=None, description="Predicted/detected attack class")
    detected_attack_type: Optional[str] = None
    severity: Optional[str] = None
    confidence: Optional[float] = None
    status: Optional[str] = None
    details: Optional[str] = None
    event_type: Optional[str] = None
    timestamp: Optional[str] = None
    extra: Optional[Dict[str, Any]] = None


@router.post("/explain")
async def explain_alert(payload: ExplainRequest, tenant: CurrentTenant):
    """Generate an AI (Groq) explanation and recommended actions for a detection/alert."""
    context = payload.model_dump(exclude_none=True)
    context.pop("extra", None)
    if payload.extra:
        context.update({f"extra_{k}": v for k, v in payload.extra.items()})
    context["tenant_id"] = tenant.id

    # Normalize primary label field
    if not context.get("prediction") and context.get("detected_attack_type"):
        context["prediction"] = context["detected_attack_type"]

    if not context.get("prediction") and not context.get("details"):
        raise HTTPException(status_code=400, detail="Provide prediction/detected_attack_type or details to explain.")

    try:
        result = await explain_detection(context)
        return result
    except ValueError as e:
        raise HTTPException(status_code=503, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI explanation failed: {str(e)}")
