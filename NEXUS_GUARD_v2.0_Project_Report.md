# NEXUS GUARD v2.0 — Project Report

**Enterprise AI-Powered Cybersecurity Platform for EV Charging Infrastructure**  
**Version:** 2.0.0  
**Date:** November 2026  
**Status:** Enterprise Foundation Build — Fully Runnable  
**Document Type:** Technical & Operational Report  

---

## 1. Executive Summary

NEXUS GUARD v2.0 is an enterprise-grade, AI-powered cybersecurity operating system for Electric Vehicle (EV) charging infrastructure. It delivers real-time detection of cyber-attack patterns against charging stations using a PyTorch Transformer-based classifier, explains detections via multi-head self-attention weights, and serves a futuristic SOC-style dashboard for security analysts.

The project evolved from an academic prototype into a production-ready foundation with multi-tenancy, JWT authentication, rate limiting, security headers, Kafka/Redpanda streaming, WebSocket live feeds, database migrations (Alembic), Docker orchestration, and a TypeScript/React frontend.

**Critical Scope Clarification:** NEXUS GUARD protects **EV Charging Stations (EVSE)** and the OCPP network protocol between stations and cloud Central Systems (CSMS). It does **not** directly monitor the electronics inside a personal EV bike/e-bike. However, it protects the *charging session* while an EV bike is plugged into a monitored station.

---

## 2. Project Background

As Electric Vehicle Supply Equipment (EVSE) and smart charging grids expand, charging stations increasingly rely on network protocols such as **OCPP (Open Charge Point Protocol 1.6J / 2.0.1)** to communicate with cloud Central Systems (CSMS). These cyber-physical systems face emerging threats including:

- Network Denial of Service (DoS)
- Telemetry tampering (data integrity spoofing)
- Credential stuffing / unauthorized access
- Controller firmware manipulation / malware activity

NEXUS GUARD addresses these threats by ingesting multi-modal EV telemetry (electrical measurements + network protocol traffic), establishing a baseline of normal behavior, and dynamically classifying attack patterns using a Transformer neural network.

> **Academic Prototype Disclosure:** This system utilizes safe synthetic and simulated telemetry data. No real-world attacks or harmful malware are executed. Evaluation metrics (100% accuracy) are derived from a balanced synthetic dataset and should not be interpreted as real-world performance guarantees.

---

## 3. Attack Categories Detected

| Class | Attack | Threat Level | Key Indicators |
|-------|--------|--------------|----------------|
| 0 | NORMAL | NORMAL | Nominal AC/DC voltage, integrity ≥ 0.98 |
| 1 | DoS ATTACK | CRITICAL | Traffic surge (180–600 req/s), packet count (>20,000 pkts), response latency spike (>300ms) |
| 2 | DATA TAMPERING | HIGH | Power ≠ V × I violation, energy skew, HMAC/checksum failure, integrity score < 0.70 |
| 3 | UNAUTHORIZED ACCESS | HIGH / MEDIUM | Repeated auth failures (`OCPP_Authorize`), unknown rogue IP/MAC, brute-force stuffing |
| 4 | MALWARE ACTIVITY | CRITICAL | Out-of-order command sequence, anomalous command frequency (>45 cmds/min), unexpected firmware/relay cycles |

---

## 4. End-to-End Pipeline Architecture

```
EV Charging Stations (EV-CS-01 to 06)
    │
    ▼
OCPP & Telemetry Data (Packets & MeterValues)
    │
    ▼
Data Injection Engine (Synthetic & CSV Upload)
    │
    ▼
Traffic Analysis (RPS, Latency, Auth Fails, Packets)
    │
    ▼
Feature Extraction (16 Cyber-Physical Features)
    │
    ▼
Transformer Classifier (Multi-Head Self-Attention)
    │
    ▼
5-Class Prediction (Confidence & Attention)
    │
    ▼
Intrusion Alert Engine (Severity & SOC Action)
    │
    ▼
Cybersecurity Dashboard (Real-time SOC Interface)
```

### The 5 Main Stages

1. **Data Injection:** Continuous telemetry ingestion supporting synthetic datasets, live simulation, single-step injection, and CSV upload.
2. **Traffic Analysis:** Real-time traffic rate (RPS), throughput volume, packet counts, and latency profiling.
3. **Feature Extraction:** 16 engineered cyber-physical features including voltage deviation, energy consistency, traffic intensity index, authentication failure rate, and integrity score.
4. **Transformer Classifier:** PyTorch Tabular Transformer projecting features into token embeddings, processed via Multi-Head Self-Attention layers, outputting a 5-class softmax posterior.
5. **Intrusion Alert Engine:** Produces actionable alerts with Alert ID, affected station, confidence score, severity rating (LOW/MEDIUM/HIGH/CRITICAL), and domain-specific incident response actions.

---

## 5. AI Transformer Model Architecture

| Parameter | Specification |
|-----------|---------------|
| Framework | PyTorch 2.14+ |
| Input Dimension | 16 engineered features |
| Embedding Dimension (d_model) | 32 |
| Attention Heads (n_head) | 4 |
| Encoder Layers | 2 Transformer encoder layers |
| Activation | GELU with Layer Normalization |
| Dropout | 0.1 |
| Optimizer | AdamW (lr=0.002, weight_decay=1e-4) |
| Scheduler | CosineAnnealingLR |
| Output Classes | 5 (NORMAL, DoS, DATA TAMPERING, UNAUTHORIZED ACCESS, MALWARE ACTIVITY) |
| Explainability | CLS-token attention weights extracted per feature |

### Evaluation Metrics (Synthetic Dataset)
- **Overall Accuracy:** 100.0%
- **Macro Precision:** 100.0%
- **Macro Recall:** 100.0%
- **Macro F1-Score:** 100.0%
- **Validation Samples:** 800 (stratified, 20% of 4,000)

> **Note:** Perfect metrics are expected because attack patterns in the synthetic dataset are engineered to be separable. Real-world deployment requires drift detection, adversarial testing, and continual retraining.

---

## 6. Feature Engineering (16 Features)

| # | Feature | Formula / Description |
|---|---------|----------------------|
| 1 | norm_voltage | Voltage / 450.0 |
| 2 | norm_current | Current / 200.0 |
| 3 | norm_power | Power / 150.0 |
| 4 | norm_energy | Energy / 100.0 |
| 5 | voltage_dev | \|V − V_nominal\| / V_nominal |
| 6 | energy_rate_dev | \|(P × t/60) − E_meter\| / E |
| 7 | packet_rate | Packets / (duration × 60 + 1) |
| 8 | request_freq | Requests per second (RPS) |
| 9 | response_time_ms | Response latency in milliseconds |
| 10 | auth_fail_rate | 1.0 if authentication failed, else 0.0 |
| 11 | command_freq | Commands per minute |
| 12 | integrity_score | Data integrity score (0.0–1.0) |
| 13 | traffic_intensity | (RPS/25) + (Latency/250) + (Pkts/15) |
| 14 | session_duration | Charging session duration in minutes |
| 15 | protocol_type_idx | OCPP message type index |
| 16 | station_load_factor | Power / 150 kW (capped at 1.5) |

---

## 7. Tech Stack

| Layer | Technology | Purpose |
|-------|------------|---------|
| **Backend Language** | Python 3.11+ | Application logic, ML inference |
| **API Framework** | FastAPI 0.109+ | REST API, async request handling |
| **ASGI Server** | Uvicorn 0.27+ | Production-grade HTTP server |
| **ML Framework** | PyTorch 2.1+ | Transformer model training & inference |
| **ML Preprocessing** | scikit-learn 1.3+ | StandardScaler, train/val split, metrics |
| **Data Manipulation** | Pandas 2.1+, NumPy 1.26+ | Dataset handling, numerical operations |
| **Database (Prod)** | PostgreSQL 15+ | Multi-tenant relational storage |
| **Database (Dev)** | SQLite | Local development fallback |
| **DB Toolkit** | SQLAlchemy 2.0 (async) + Alembic | ORM, schema migrations |
| **Caching / Rate Limit** | Redis 7+ | Session cache, API rate limiting |
| **Streaming** | Redpanda / Apache Kafka | Real-time OCPP telemetry ingestion |
| **Object Storage** | MinIO (S3-compatible) | Model artifact versioning |
| **Distributed Tracing** | Jaeger | OpenTelemetry observability |
| **Frontend Framework** | React 18 + TypeScript | Single-page application |
| **State Management** | TanStack React Query | Server-state caching & synchronization |
| **Animations** | Framer Motion | Page transitions, entrance animations |
| **Charts** | Chart.js | Traffic line, threat doughnut, attention bar |
| **Styling** | Tailwind CSS + Custom CSS | Futuristic dark theme, glassmorphism |
| **Icons** | Lucide React | UI iconography |
| **Fonts** | Space Grotesk, Inter, JetBrains Mono | Display, body, monospace typography |
| **Containerization** | Docker + Docker Compose | Multi-service deployment |
| **Authentication** | JWT (python-jose), bcrypt | Stateless auth, password hashing |
| **API Security** | slowapi, CORS, TrustedHost | Rate limiting, origin policy, host validation |

---

## 8. API Endpoints

| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/` | GET | Serve NEXUS GUARD SPA dashboard | No |
| `/api/status` | GET | System health & mode disclosure | No (rate-limited) |
| `/api/health` | GET | Kubernetes liveness/readiness probe | No |
| `/api/auth/token` | POST | JWT login (access + refresh tokens) | No |
| `/api/auth/me` | GET | Current user profile | Yes |
| `/api/telemetry/simulate` | POST | Simulate synthetic telemetry event | Yes (tenant-scoped) |
| `/api/telemetry/inject` | POST | Inject custom telemetry record | Yes (tenant-scoped) |
| `/api/telemetry/upload-csv` | POST | Bulk CSV ingestion (max 250 records) | Yes (tenant-scoped) |
| `/api/telemetry/download-dataset` | GET | Download 4,000-sample synthetic CSV | No |
| `/api/telemetry/download-sample` | GET | Download 100-row test CSV | No |
| `/api/stations` | GET | List charging stations (tenant-scoped) | Yes |
| `/api/stations/{id}` | GET | Station detail, alerts, logs | Yes |
| `/api/alerts` | GET/DELETE | List/clear intrusion alerts (tenant-scoped) | Yes |
| `/api/logs` | GET/DELETE/export-csv | Security event log & CSV audit export | Yes |
| `/api/analytics/overview` | GET | Dashboard KPIs, distribution, recent traffic | Yes |
| `/api/model/info` | GET | Model architecture, metrics, confusion matrix | Yes |
| `/api/model/retrain` | POST | Trigger retraining on synthetic data | Yes |
| `/api/ws/alerts/{tenant_id}` | WebSocket | Real-time intrusion alert stream | Yes |
| `/api/ws/pipeline/{tenant_id}` | WebSocket | Real-time pipeline stage events | Yes |

---

## 9. Database Schema (Multi-Tenant)

| Table | Description |
|-------|-------------|
| `tenants` | Charging network operators (multi-tenant isolation) |
| `users` | SOC analysts, admins, auditors with RBAC roles |
| `api_keys` | Programmatic access keys per user/tenant |
| `stations` | EV charging stations (EV-CS-01 to EV-CS-06) |
| `telemetry_records` | Raw + classified telemetry with features JSON |
| `alerts` | Intrusion alerts with severity & recommended response |
| `security_logs` | Immutable audit trail of all classifications |
| `audit_logs` | Admin actions, config changes, user access log |

---

## 10. UI/UX Design System

### Visual Theme
- **Background:** Deep space `#04060f` with animated aurora gradients (cyan & purple drifting orbs)
- **Accent Colors:** Plasma Cyan `#00e5ff`, Plasma Blue `#3d7bff`, Plasma Purple `#b06bff`, Plasma Emerald `#10e6a1`, Plasma Amber `#ffb020`, Plasma Red `#ff3b5c`
- **Typography:** Space Grotesk (headings), Inter (body), JetBrains Mono (data/mono)
- **Surfaces:** Glassmorphism cards with `backdrop-filter: blur(20px)`, 1px borders, subtle shadows

### Animations
- **Aurora Drift:** Two blurred gradient orbs continuously drifting across the background
- **Neural Particles:** Floating particles simulating network data flow
- **Skeleton Loaders:** Shimmering placeholders for KPIs, charts, and tables during data fetch
- **Entrance:** Staggered fade-in-up animations for cards and sections
- **Pipeline Stages:** Pulsing glow effect on the active transformer pipeline stage
- **Badges:** Severity-based pulse animations (CRITICAL = red pulse, HIGH = amber, etc.)
- **Buttons:** Gradient backgrounds with shine sweep on hover
- **Preloader:** Full-screen initialization screen with spinning logo and progress bar

### Responsive Design
- Grid layouts: 1 column (mobile), 2 columns (tablet), 3–6 columns (desktop)
- Collapsible navigation, overflow-x for tables on small screens
- Touch-friendly button sizes and spacing

---

## 11. Multi-Tenancy & Security

### Tenant Isolation
- Every database row is tagged with `tenant_id`
- All API queries filter by `tenant_id`
- Users belong to exactly one tenant
- Alerts, stations, telemetry, and logs are tenant-scoped

### Role-Based Access Control (RBAC)

| Role | Permissions |
|------|-------------|
| **admin** | Full access: stations, alerts, logs, model, users, tenants, system config |
| **security_manager** | Read/write stations, alerts, logs, model retrain, view users/metrics |
| **soc_analyst** | Read stations, read/write alerts, view logs, view model |
| **grid_operator** | Read/write stations, read alerts/logs/model |
| **read_only_auditor** | Read-only access to all data + system metrics |

### Security Controls
- **Authentication:** JWT access tokens (30 min) + refresh tokens (7 days)
- **API Keys:** For programmatic access with prefix + hash storage
- **Rate Limiting:** 30 req/min (status), 10 req/min (login), 100 req/min (default)
- **CORS:** Configurable origins, credentials allowed
- **Security Headers:** CSP, X-Frame-Options (DENY), X-Content-Type-Options (nosniff), HSTS (production), Referrer-Policy
- **Trusted Hosts:** Production hostname restriction
- **Audit Logging:** Immutable append-only log of admin actions and user events

---

## 12. Infrastructure & Deployment

### Docker Compose Stack
| Service | Image | Port | Purpose |
|---------|-------|------|---------|
| `nexusguard-api` | Custom Dockerfile | 8000 | FastAPI application |
| `db` | postgres:15-alpine | 5432 | Production database |
| `redis` | redis:7-alpine | 6379 | Caching & rate limiting |
| `kafka` | Redpanda | 9092 | Telemetry event streaming |
| `minio` | minio/minio | 9000/9001 | Model artifact storage |
| `jaeger` | jaegertracing/all-in-one | 16686/14268/4317 | Distributed tracing |

### Health Checks
- API: `/api/health` returns model status, database connectivity, timestamp
- Database: `pg_isready`
- Redis: `redis-cli ping`
- Kafka: `rpk cluster health`
- MinIO: HTTP health endpoint

---

## 13. EV Bike Hacking Context & Scope Clarification

### Important Distinction

| Asset | Monitored by NEXUS GUARD? | Monitoring Method |
|-------|--------------------------|-------------------|
| EV Charging Station (EVSE) | ✅ Yes | Direct OCPP telemetry ingestion |
| Charging Session (bike plugged in) | ✅ Indirectly | Monitors station-side telemetry during session |
| EV Bike / E-Bike Electronics | ❌ No | No access to bike's BMS, motor controller, or onboard firmware |
| Bike Companion App | ❌ No | No integration with mobile applications |
| Bike Bluetooth/Wi-Fi Radios | ❌ No | No radio-frequency or device-pairing inspection |

### If You Suspect Your EV Bike Is Hacked

Since NEXUS GUARD cannot diagnose your personal EV bike, follow these steps:

1. **Immediate Safety:** Stop riding if the motor or brakes behave erratically. Unplug from any charger.
2. **Disconnect Connectivity:** Turn off Bluetooth, Wi-Fi, and cellular on the bike and in the companion app.
3. **Check for Anomalies:** Unusual battery drain, motor surges, strange error codes, GPS jumping, unknown paired devices.
4. **Inspect Physically:** Look for opened casings, unknown dongles, spliced wires, or SIM cards attached to the controller.
5. **Review App Activity:** Check ride history, location logs, and settings changes in the companion app.
6. **Change Credentials:** Reset your app password and enable two-factor authentication (2FA).
7. **Contact Manufacturer:** Provide your bike's serial number and request a firmware re-flash or factory reset at an authorized service center.
8. **Document Evidence:** Photograph error codes, unusual app screens, and any physical tampering.
9. **Report to Authorities:** If theft, stalking, or criminal tampering is suspected, contact local law enforcement.

### Where NEXUS GUARD Helps EV Bike Owners Indirectly

If you charge your EV bike at a **public or commercial charging station** running NEXUS GUARD, the system protects your charging session by detecting:
- **Unauthorized Access:** Someone attempting to hijack the charging session via credential stuffing
- **Data Tampering:** Manipulation of voltage, current, or energy readings during your charge
- **Malware Activity:** Abnormal OCPP commands sent to the station while your bike is connected
- **DoS Attack:** Traffic flooding that prevents your bike from charging

---

## 14. How to Run the System

### Local Development

```powershell
# 1. Navigate to project directory
cd C:\Users\ASUS\Downloads\Cybersecurity-Tools-AITransformer-Based-EV-Charging-Cyberattack-Detection

# 2. Install Python dependencies
pip install -r requirements.txt

# 3. Launch the server (auto-trains model if weights are missing)
python run_server.py

# 4. Open the SOC Dashboard
# http://127.0.0.1:8000

# 5. Run integration tests
python test_system.py http://127.0.0.1:8000
```

### Production with Docker

```powershell
# 1. Copy environment config
cp .env.example .env
# Edit .env with production values (SECRET_KEY, DATABASE_URL, CORS_ORIGINS)

# 2. Launch full stack
docker-compose up -d

# 3. Access dashboard
# http://localhost:8000
```

### Environment Variables (`.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `ENVIRONMENT` | development | development \| staging \| production |
| `SECRET_KEY` | dev-secret-key-change-in-production | JWT signing key |
| `PORT` | 8000 | Server listen port |
| `DATABASE_URL` | sqlite+aiosqlite:///data/cyber_defense.db | PostgreSQL connection string |
| `REDIS_URL` | redis://redis:6379/0 | Cache & rate limit |
| `KAFKA_BOOTSTRAP_SERVERS` | kafka:9092 | Redpanda/Kafka broker |
| `CORS_ORIGINS` | * | Allowed frontend origins |
| `ENABLE_REALTIME_WS` | true | Enable Kafka streaming consumer |

---

## 15. Future Roadmap

| Phase | Focus | Key Deliverables |
|-------|-------|-----------------|
| **Phase 0** (Complete) | Productionize prototype | Auth, RBAC, multi-tenancy, Docker, migrations, TypeScript frontend |
| **Phase 1** | Real-time streaming | Kafka consumer, WebSocket live feed, TimescaleDB |
| **Phase 2** | Enterprise SOC | SIEM webhooks, STIX/TAXII export, SLA dashboards, tenant billing |
| **Phase 3** | AI Intelligence | Temporal Transformer-X, drift detection, federated learning, adversarial testing |
| **Phase 4** | Research Platform | Public benchmark suite, digital twin grid, model cards, academic export |

---

## 16. Conclusion

NEXUS GUARD v2.0 transforms the original academic prototype into an enterprise-ready cybersecurity platform for EV charging infrastructure. It combines a Transformer-based AI classifier with multi-tenant security, real-time streaming, and a futuristic SOC dashboard to detect and respond to cyber-attacks on EV charging stations.

**Scope Reminder:** The system protects charging infrastructure and charging sessions. It does **not** monitor the internal electronics of personal EV bikes. For bike-specific security concerns, contact the vehicle manufacturer and follow standard IoT security practices.

---

**Document End**  
**Generated:** November 2026  
**Project:** NEXUS GUARD v2.0 — Transformer-Based EV Charging Cyber Attack Detection  
