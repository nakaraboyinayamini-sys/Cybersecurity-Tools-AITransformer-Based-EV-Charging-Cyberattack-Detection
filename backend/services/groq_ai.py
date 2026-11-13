"""
Groq LLM integration for alert explanation and SOC assistance.
Uses Groq's OpenAI-compatible chat completions API (httpx, no extra SDK required).
"""

import os
from typing import Any, Dict, List, Optional

import httpx

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"
DEFAULT_MODEL = "openai/gpt-oss-120b"


def _get_config() -> tuple[Optional[str], str]:
    api_key = os.getenv("GROQ_API_KEY")
    model = os.getenv("GROQ_MODEL") or DEFAULT_MODEL
    return api_key, model


SYSTEM_PROMPT = (
    "You are an expert EV charging infrastructure cybersecurity analyst (SOC). "
    "You explain detections for an AI-based EV charging cyber defense system.\n\n"
    "Attack classes:\n"
    "- NORMAL: baseline safe operation.\n"
    "- DoS ATTACK: flooding/high traffic causing unavailability (high request/packet rates, high latency).\n"
    "- DATA TAMPERING: altered/falsified telemetry or integrity violations (low integrity score, inconsistent electrical/energy values).\n"
    "- UNAUTHORIZED ACCESS: invalid/failed authentication or rogue access attempts (auth failures, suspicious authorize behavior).\n"
    "- MALWARE ACTIVITY: malicious/abnormal commands or control behavior (anomalous command frequency, suspicious firmware/remote actions).\n\n"
    "Given alert/detection context, provide:\n"
    "1) What this means (plain English)\n"
    "2) Why it was likely flagged (key signals from the context)\n"
    "3) Potential impact on EV charging operations\n"
    "4) Recommended immediate actions (practical, prioritized)\n"
    "Be accurate, concise, and do not invent details not present in the context. "
    "If context is limited, state assumptions clearly."
)


def _build_user_prompt(context: Dict[str, Any]) -> str:
    lines = ["Detection/alert context:"]
    for k, v in context.items():
        if v is None or v == "":
            continue
        lines.append(f"- {k}: {v}")
    lines.append(
        "\nRespond with clear sections: Summary, Why flagged, Potential impact, Recommended actions."
    )
    return "\n".join(lines)


async def explain_detection(context: Dict[str, Any]) -> Dict[str, Any]:
    api_key, model = _get_config()
    if not api_key:
        raise ValueError("GROQ_API_KEY is not configured")

    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": _build_user_prompt(context)},
        ],
        "temperature": 0.2,
        "max_tokens": 700,
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    timeout = httpx.Timeout(30.0, connect=10.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(GROQ_API_URL, json=payload, headers=headers)
        if resp.status_code >= 400:
            detail = resp.text
            raise RuntimeError(f"Groq API error {resp.status_code}: {detail[:300]}")
        data = resp.json()

    choices = data.get("choices") or []
    content = ""
    if choices:
        content = (choices[0].get("message") or {}).get("content") or ""
    return {
        "status": "success",
        "model": data.get("model", model),
        "explanation": content.strip(),
        "usage": data.get("usage"),
    }
