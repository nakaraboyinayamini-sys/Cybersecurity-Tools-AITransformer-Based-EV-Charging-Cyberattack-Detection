"""
NEXUS GUARD v2.0 — FastAPI Application Entrypoint
Enterprise: Auth, RBAC, rate limiting, security headers, async DB, telemetry pipeline.
"""

import os
import uuid
import time
import json
import asyncio
from datetime import datetime, timezone
from pathlib import Path
from contextlib import asynccontextmanager
import asyncio
from typing import Callable, Annotated, Set, Dict

from fastapi import FastAPI, Request, Response, HTTPException, status, Depends, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import HTMLResponse, JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

from backend.config import (
    STATIC_DIR, TEMPLATES_DIR, EVALUATION_DISCLOSURE, SYSTEM_MODE_LABEL,
    CORS_ORIGINS, ENVIRONMENT, SECRET_KEY, PROJECT_ROOT,
)
from backend import database
from backend.routes import telemetry, stations, alerts, logs, model_view, analytics
from backend.pipeline.inference import get_inference_pipeline
from backend.pipeline.data_generator import EVDataGenerator
from backend.deps import (
    get_current_user_optional, get_current_active_user, get_current_tenant,
    require_permission, Role,
)
from backend.models_db import User, Tenant
from backend.security import (
    create_access_token, create_refresh_token, verify_password,
)
from backend.streaming.kafka_consumer import get_stream_consumer


# ---------------------------------------------------------------------------
# Rate Limiter
# ---------------------------------------------------------------------------
limiter = Limiter(key_func=get_remote_address, default_limits=["100/minute"])


# ---------------------------------------------------------------------------
# Security Headers Middleware
# ---------------------------------------------------------------------------
class SecurityHeadersMiddleware:
    def __init__(self, app: Callable):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        async def send_with_headers(message):
            if message["type"] == "http.response.start":
                headers = dict(message.get("headers", []))
                # Prevent clickjacking
                headers.setdefault(b"x-frame-options", b"DENY")
                # MIME sniffing protection
                headers.setdefault(b"x-content-type-options", b"nosniff")
                # Referrer policy
                headers.setdefault(b"referrer-policy", b"strict-origin-when-cross-origin")
                # Permissions policy
                headers.setdefault(
                    b"permissions-policy",
                    b"camera=(), microphone=(), geolocation=()",
                )
                # HSTS in production
                if ENVIRONMENT == "production":
                    headers.setdefault(b"strict-transport-security", b"max-age=31536000; includeSubDomains")
                # Content Security Policy (relaxed for CDN assets; tighten in prod)
                csp = (
                    "default-src 'self'; "
                    "script-src 'self' 'unsafe-inline' 'unsafe-eval' "
                    "https://cdn.tailwindcss.com https://unpkg.com https://cdn.jsdelivr.net; "
                    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
                    "font-src 'self' https://fonts.gstatic.com; "
                    "img-src 'self' data:; "
                    "connect-src 'self' ws: wss:; "
                    "base-uri 'self';"
                )
                headers.setdefault(b"content-security-policy", csp.encode())
                message["headers"] = list(headers.items())
            await send(message)

        await self.app(scope, receive, send_with_headers)


# ---------------------------------------------------------------------------
# Request ID / Correlation ID Middleware
# ---------------------------------------------------------------------------
class RequestIdMiddleware:
    def __init__(self, app: Callable):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        request_id = str(uuid.uuid4())

        async def send_with_request_id(message):
            if message["type"] == "http.response.start":
                headers = dict(message.get("headers", []))
                headers.setdefault(b"x-request-id", request_id.encode())
                message["headers"] = list(headers.items())
            await send(message)

        # Store request_id in scope for downstream access
        scope["request_id"] = request_id
        await self.app(scope, receive, send_with_request_id)


# ---------------------------------------------------------------------------
# Tenant Context Middleware
# ---------------------------------------------------------------------------
class TenantContextMiddleware:
    def __init__(self, app: Callable):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        # Extract tenant from header for downstream use
        headers = dict(scope.get("headers", []))
        tenant_id = headers.get(b"x-tenant-id", b"tenant-default").decode()
        scope["tenant_id"] = tenant_id

        await self.app(scope, receive, send)


# ---------------------------------------------------------------------------
# WebSocket Connection Manager — Real-time Alert Feed
# ---------------------------------------------------------------------------
class ConnectionManager:
    """Manages active WebSocket connections for real-time alert streaming."""

    def __init__(self):
        # tenant_id -> set of WebSockets
        self.active_connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, tenant_id: str):
        await websocket.accept()
        self.active_connections.setdefault(tenant_id, set()).add(websocket)

    def disconnect(self, websocket: WebSocket, tenant_id: str):
        conns = self.active_connections.get(tenant_id, set())
        conns.discard(websocket)
        if not conns:
            self.active_connections.pop(tenant_id, None)

    async def broadcast_alert(self, alert: dict, tenant_id: str):
        """Send an alert to all WebSocket clients subscribed to a tenant."""
        conns = self.active_connections.get(tenant_id, set())
        if not conns:
            return
        message = json.dumps({
            "type": "intrusion_alert",
            "tenant_id": tenant_id,
            "data": alert,
        })
        dead = []
        for ws in conns:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws, tenant_id)

    async def broadcast_pipeline_event(self, event: dict, tenant_id: str):
        """Send a pipeline stage event to all WebSocket clients subscribed to a tenant."""
        conns = self.active_connections.get(tenant_id, set())
        if not conns:
            return
        message = json.dumps({
            "type": "pipeline_event",
            "tenant_id": tenant_id,
            "data": event,
        })
        dead = []
        for ws in conns:
            try:
                await ws.send_text(message)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(ws, tenant_id)


manager = ConnectionManager()


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    # 1. Initialize async SQLAlchemy engine + seed default tenant/stations
    print("[Startup] Initializing async database engine...")
    await database.init_db()

    # 2. Legacy SQLite seed (keeps existing pipeline working)
    conn = database.get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) as count FROM telemetry_records")
    count = cursor.fetchone()["count"]
    conn.close()

    if count == 0:
        print("[Startup] Pre-populating baseline EV charging telemetry & initial demo alerts...")
        generator = EVDataGenerator(seed=101)
        pipeline = get_inference_pipeline()
        seed_plan = (
            ["NORMAL"] * 14 +
            ["DoS ATTACK", "DATA TAMPERING", "UNAUTHORIZED ACCESS", "MALWARE ACTIVITY", "NORMAL", "NORMAL"]
        )
        for atk in seed_plan:
            rec = generator.generate_record(attack_type=atk)
            pipeline.process_telemetry(rec, persist=True)
        print(f"[Startup] Successfully seeded {len(seed_plan)} initial telemetry records.")
    else:
        print(f"[Startup] Database already contains {count} telemetry records.")

    # 3. Ensure inference pipeline is ready
    pipeline = get_inference_pipeline()
    pipeline.ensure_ready()
    print("[Startup] AI Transformer Inference Engine is ONLINE.")

    # 4. Start Kafka/Redpanda streaming consumer (if enabled)
    enable_realtime = os.getenv("ENABLE_REALTIME_WS", "true").lower() == "true"
    consumer = get_stream_consumer()

    async def _on_alert(alert: dict):
        """Callback invoked when the streaming consumer produces an alert."""
        tenant_id = alert.get("tenant_id", "tenant-default")
        await manager.broadcast_alert(alert, tenant_id)

    consumer.on_alert = _on_alert

    if enable_realtime:
        try:
            await consumer.start()
            print("[Startup] Kafka/Redpanda streaming consumer is ONLINE.")
        except Exception as e:
            print(f"[Startup] Kafka consumer failed to start (streaming disabled): {e}")

    yield

    # Shutdown streaming consumer
    if enable_realtime and consumer:
        try:
            await consumer.stop()
        except Exception as e:
            print(f"[Shutdown] Error stopping Kafka consumer: {e}")

    print("[Shutdown] Cleaning up resources...")


# ---------------------------------------------------------------------------
# App Factory
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Nexus Guard — EV Charging Cyber Defense",
    description="Enterprise AI-Powered Security Monitoring for Electric Vehicle Infrastructure",
    version="2.0.0",
    lifespan=lifespan,
    docs_url="/api/docs" if ENVIRONMENT != "production" else None,
    redoc_url="/api/redoc" if ENVIRONMENT != "production" else None,
)

# --- Middleware (order matters) ---
app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestIdMiddleware)
app.add_middleware(TenantContextMiddleware)

# Trusted host (production)
if ENVIRONMENT == "production":
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["nexus-guard.example.com", "*.nexus-guard.example.com"])

# CORS
cors_origins_env = os.getenv("CORS_ORIGINS", "*")
allowed_origins = [orig.strip() for orig in cors_origins_env.split(",") if orig.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if "*" not in allowed_origins else ["*"],
    allow_origin_regex=r"^https?://.*" if "*" in allowed_origins else None,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# --- Static & Templates ---
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")
templates = Jinja2Templates(directory=str(TEMPLATES_DIR))

# --- EV Shield AI dashboard (Svelte + Vite build) ---
# Served at "/" once frontend/dashboard has been built (dist/ exists);
# the legacy template SPA remains reachable and is used as a fallback.
DASHBOARD_DIST = PROJECT_ROOT / "frontend" / "dashboard" / "dist"
if (DASHBOARD_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(DASHBOARD_DIST / "assets")), name="dashboard_assets")

# --- API Routers ---
app.include_router(telemetry.router)
app.include_router(stations.router)
app.include_router(alerts.router)
app.include_router(logs.router)
app.include_router(model_view.router)
app.include_router(analytics.router)


# ---------------------------------------------------------------------------
# Public endpoints (no auth)
# ---------------------------------------------------------------------------
@app.get("/", response_class=HTMLResponse)
async def serve_index(request: Request):
    """Serve the EV Shield AI dashboard (built Svelte SPA) when available;
    otherwise fall back to the legacy template dashboard."""
    if DASHBOARD_DIST.exists():
        index_file = DASHBOARD_DIST / "index.html"
        return HTMLResponse(
            content=index_file.read_text(encoding="utf-8"),
            headers={"Cache-Control": "no-store"},
        )
    api_url = os.getenv("API_URL", "").strip()
    return templates.TemplateResponse(
        request=request,
        name="index.html",
        context={"api_base_url": api_url},
    )


@app.get("/api/status")
@limiter.limit("30/minute")
async def get_system_status(request: Request):
    """System health check and mode disclosure (public, rate-limited)."""
    pipeline = get_inference_pipeline()
    return {
        "status": "ONLINE",
        "ai_engine": "ONLINE",
        "model_loaded": pipeline.model is not None,
        "mode": SYSTEM_MODE_LABEL,
        "evaluation_disclosure": EVALUATION_DISCLOSURE,
        "supported_attacks": [
            "DoS ATTACK",
            "DATA TAMPERING",
            "UNAUTHORIZED ACCESS",
            "MALWARE ACTIVITY",
        ],
        "version": "2.0.0",
        "environment": ENVIRONMENT,
    }


@app.get("/api/health")
async def health_check():
    """Kubernetes-style liveness/readiness probe."""
    pipeline = get_inference_pipeline()
    db_ok = True
    try:
        conn = database.get_db_connection()
        conn.execute("SELECT 1")
        conn.close()
    except Exception:
        db_ok = False

    return {
        "status": "healthy" if (pipeline.model is not None and db_ok) else "degraded",
        "model_loaded": pipeline.model is not None,
        "database": "connected" if db_ok else "disconnected",
        "timestamp": time.time(),
    }


@app.get("/health")
async def health_alias():
    """Unprefixed alias of /api/health so external probers/monitors don't 404."""
    return await health_check()


# ---------------------------------------------------------------------------
# Auth endpoints (minimal: login, refresh, me)
# ---------------------------------------------------------------------------
@app.post("/api/auth/token")
@limiter.limit("10/minute")
async def login(request: Request, username: str = "", password: str = ""):
    """Simple username/password login → returns JWT access + refresh tokens."""
    if not username or not password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username and password required",
        )

    async with database.get_db_session() as session:
        from sqlalchemy import select
        from backend.security import verify_password

        result = await session.execute(select(User).where(User.username == username))
        user = result.scalar_one_or_none()
        if not user or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Account inactive",
            )

        access_token = create_access_token(
            {"sub": user.id, "username": user.username, "roles": user.role_list, "tenant_id": user.tenant_id}
        )
        refresh_token = create_refresh_token({"sub": user.id})
        user.last_login = datetime.now(timezone.utc)
        await session.commit()

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "roles": user.role_list,
                "tenant_id": user.tenant_id,
            },
        }


@app.get("/api/auth/me")
async def get_me(current_user: Annotated[User, Depends(get_current_active_user)]):
    """Return current authenticated user profile."""
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "roles": current_user.role_list,
        "tenant_id": current_user.tenant_id,
        "is_active": current_user.is_active,
        "is_superuser": current_user.is_superuser,
    }


# ---------------------------------------------------------------------------
# WebSocket — Real-time Alert & Pipeline Feed
# ---------------------------------------------------------------------------
@app.websocket("/api/ws/alerts/{tenant_id}")
async def websocket_alerts(websocket: WebSocket, tenant_id: str):
    """
    WebSocket endpoint for real-time intrusion alerts and pipeline events.
    Clients subscribe to a tenant_id and receive JSON messages when alerts fire.
    """
    await manager.connect(websocket, tenant_id)
    try:
        # Send initial connection confirmation
        await websocket.send_text(json.dumps({
            "type": "connected",
            "tenant_id": tenant_id,
            "message": "Real-time alert feed active",
        }))
        while True:
            # Keep connection alive; client can ping or send heartbeats
            data = await websocket.receive_text()
            # Echo pong for heartbeat
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_text(json.dumps({"type": "pong", "tenant_id": tenant_id}))
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket, tenant_id)
    except Exception:
        manager.disconnect(websocket, tenant_id)


@app.websocket("/api/ws/pipeline/{tenant_id}")
async def websocket_pipeline(websocket: WebSocket, tenant_id: str):
    """
    WebSocket endpoint for real-time 5-stage pipeline visualization events.
    """
    await manager.connect(websocket, tenant_id)
    try:
        await websocket.send_text(json.dumps({
            "type": "connected",
            "tenant_id": tenant_id,
            "message": "Pipeline event feed active",
        }))
        while True:
            data = await websocket.receive_text()
            try:
                msg = json.loads(data)
                if msg.get("type") == "ping":
                    await websocket.send_text(json.dumps({"type": "pong", "tenant_id": tenant_id}))
            except json.JSONDecodeError:
                pass
    except WebSocketDisconnect:
        manager.disconnect(websocket, tenant_id)
    except Exception:
        manager.disconnect(websocket, tenant_id)


# ---------------------------------------------------------------------------
# WebSocket — EV Shield AI live SOC stream
# ---------------------------------------------------------------------------
WS_STREAM_INTERVAL = float(os.getenv("WS_STREAM_INTERVAL", "2.0"))


@app.websocket("/ws")
async def websocket_live_stream(websocket: WebSocket):
    """
    Live stream endpoint for the EV Shield AI SOC dashboard.

    Every WS_STREAM_INTERVAL seconds it generates one synthetic EV charging
    telemetry record and pushes it through the REAL Transformer inference
    pipeline (FeatureExtractor → Scaler → Transformer classifier → Alert
    engine), persisting the evaluation, then streams the full result:
        {"type": "event", "data": <pipeline result dict>}
    """
    await websocket.accept()
    live_generator = EVDataGenerator(seed=None)  # stochastic, for streaming
    pipeline = get_inference_pipeline()
    pipeline.ensure_ready()
    try:
        await websocket.send_text(json.dumps({"type": "connected", "message": "EV Shield live stream active"}))
        while True:
            try:
                record = live_generator.generate_record()
                result = pipeline.process_telemetry(record, persist=True)
                await websocket.send_text(json.dumps({"type": "event", "data": result}))
            except Exception as exc:  # one bad event must not kill the stream
                await websocket.send_text(json.dumps({"type": "warn", "message": str(exc)}))
            await asyncio.sleep(WS_STREAM_INTERVAL)
    except WebSocketDisconnect:
        pass
    except Exception:
        pass

