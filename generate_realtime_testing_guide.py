"""
Generate EVcypher/NEXUS GUARD real-time testing guide PDF.
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
                                PageBreak, ListFlowable, ListItem)
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Polygon
from reportlab.lib.enums import TA_CENTER
import datetime

W, H = A4
M = 18 * mm

styles = getSampleStyleSheet()
styles.add(ParagraphStyle('TitleX', parent=styles['Title'], fontSize=22, leading=26, alignment=TA_CENTER, spaceAfter=6, textColor=colors.HexColor('#0f172a')))
styles.add(ParagraphStyle('SubX', parent=styles['Normal'], fontSize=11, leading=14, alignment=TA_CENTER, textColor=colors.HexColor('#475569'), spaceAfter=12))
styles.add(ParagraphStyle('H1X', parent=styles['Heading1'], fontSize=16, leading=20, spaceBefore=10, spaceAfter=6, textColor=colors.HexColor('#0b6bcb')))
styles.add(ParagraphStyle('H2X', parent=styles['Heading2'], fontSize=12.5, leading=15, spaceBefore=8, spaceAfter=4, textColor=colors.HexColor('#1e293b')))
styles.add(ParagraphStyle('BodyX', parent=styles['Normal'], fontSize=9.5, leading=13, spaceAfter=4))
styles.add(ParagraphStyle('SmallX', parent=styles['Normal'], fontSize=8.5, leading=11, textColor=colors.HexColor('#334155')))
styles.add(ParagraphStyle('CodeX', parent=styles['Code'], fontSize=8, leading=10, backColor=colors.HexColor('#f1f5f9'), borderPadding=4, spaceAfter=4))
styles.add(ParagraphStyle('Cell', parent=styles['Normal'], fontSize=8.5, leading=10.5))
styles.add(ParagraphStyle('CellH', parent=styles['Normal'], fontSize=8.5, leading=10.5, textColor=colors.white))


def box(d, x, y, w, h, text, fill='#eff6ff', stroke='#3b82f6', fs=8, bold=False):
    d.add(Rect(x, y, w, h, fillColor=colors.HexColor(fill), strokeColor=colors.HexColor(stroke), strokeWidth=1))
    lines = text.split('\n')
    ty = y + h / 2 + (len(lines) - 1) * 5
    for i, ln in enumerate(lines):
        d.add(String(x + w / 2, ty - i * 10, ln, fontSize=fs, fillColor=colors.HexColor('#0f172a'),
                     textAnchor='middle', fontName='Helvetica-Bold' if bold else 'Helvetica'))


def arrow(d, x1, y1, x2, y2, label=None):
    import math
    d.add(Line(x1, y1, x2, y2, strokeColor=colors.HexColor('#475569'), strokeWidth=1.2))
    if x2 != x1 or y2 != y1:
        ang = math.atan2(y2 - y1, x2 - x1)
        sz = 5
        p1 = (x2 - sz * math.cos(ang - 0.5), y2 - sz * math.sin(ang - 0.5))
        p2 = (x2 - sz * math.cos(ang + 0.5), y2 - sz * math.sin(ang + 0.5))
        d.add(Polygon([x2, y2, p1[0], p1[1], p2[0], p2[1]], fillColor=colors.HexColor('#475569'), strokeColor=colors.HexColor('#475569')))
    if label:
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2 + 6
        d.add(String(mx, my, label, fontSize=7, fillColor=colors.HexColor('#334155'), textAnchor='middle'))


def diagram_realtime_flow():
    d = Drawing(500, 250)
    box(d, 10, 170, 95, 50, 'Producer\n(script / rpk /\nexternal device)', '#fef3c7', '#d97706', 7.5)
    arrow(d, 105, 195, 145, 195, 'JSON msg')
    box(d, 145, 165, 110, 60, 'Redpanda / Kafka\nTopic:\nev.telemetry.raw\n(localhost:9092)', '#fee2e2', '#dc2626', 7.5, True)
    arrow(d, 255, 195, 295, 195, 'consume')
    box(d, 295, 165, 120, 60, 'Backend Consumer\n(aiokafka)\nENABLE_REALTIME_WS=true', '#e0e7ff', '#4f46e5', 7.5)
    arrow(d, 355, 165, 355, 130)
    box(d, 250, 70, 210, 55, 'Inference Pipeline (per message)\nFeature Extraction -> Transformer Model\n-> Alert Engine -> Persist (DB)', '#ecfdf5', '#059669', 7.5, True)
    arrow(d, 250, 97, 170, 97)
    box(d, 40, 72, 130, 50, 'SQLite/DB (tenant-scoped)\ntelemetry, alerts, logs,\nstation state', '#f1f5f9', '#64748b', 7.5)
    arrow(d, 355, 70, 355, 45)
    arrow(d, 355, 45, 120, 45)
    arrow(d, 355, 45, 430, 45)
    box(d, 20, 5, 200, 35, 'Dashboard / REST API (polling)\n/api/analytics, /api/alerts, /api/stations', '#eff6ff', '#2563eb', 7.5)
    box(d, 320, 5, 170, 35, 'WebSocket push (alerts)\nws://.../api/ws/alerts/{tenant}', '#f5f3ff', '#7c3aed', 7.5)
    d.add(String(250, 235, 'Real-Time Data Flow (EVcypher / NEXUS GUARD)', fontSize=10, textAnchor='middle', fontName='Helvetica-Bold', fillColor=colors.HexColor('#0f172a')))
    return d


def diagram_pipeline():
    d = Drawing(500, 120)
    steps = [
        ('1. Data\nInjection', '#dbeafe'), ('2. Traffic\nAnalysis', '#dbeafe'),
        ('3. Feature\nExtraction (16)', '#bfdbfe'), ('4. Transformer\nClassifier', '#93c5fd'),
        ('5. Intrusion\nAlert + SOC', '#fde68a')
    ]
    x = 10
    for i, (t, c) in enumerate(steps):
        box(d, x, 35, 86, 55, t, c, '#1d4ed8', 7.5, True)
        if i < len(steps) - 1:
            arrow(d, x + 86, 62, x + 100, 62)
        x += 100
    d.add(String(250, 100, '5-Stage Inference Pipeline (per ingested record)', fontSize=10, textAnchor='middle', fontName='Helvetica-Bold'))
    d.add(String(250, 12, 'Output: predicted class (5), confidence, alert/severity, station & log updates', fontSize=8, textAnchor='middle', fillColor=colors.HexColor('#334155')))
    return d


def diagram_test_flow():
    d = Drawing(500, 170)
    box(d, 10, 110, 110, 45, 'Start Broker\nRedpanda (Docker)\nlocalhost:9092', '#fee2e2', '#dc2626', 7.5)
    arrow(d, 120, 132, 150, 132)
    box(d, 150, 110, 130, 45, 'Start Backend\nENABLE_REALTIME_WS=true\nconsumer ONLINE', '#e0e7ff', '#4f46e5', 7.5)
    arrow(d, 280, 132, 310, 132)
    box(d, 310, 110, 170, 45, 'Produce Telemetry\nrpk / producer script\nor API inject', '#fef3c7', '#d97706', 7.5)
    arrow(d, 395, 110, 395, 80)
    box(d, 280, 30, 200, 45, 'Observe & Verify\nDashboard auto-refresh, /api/analytics\n/api/alerts, /api/stations, WebSocket', '#ecfdf5', '#059669', 7.5)
    arrow(d, 280, 52, 150, 52)
    box(d, 20, 30, 130, 45, 'Trigger attack-like msg\n(high RPS/latency,\nlow integrity, auth fail)', '#fff1f2', '#e11d48', 7.5)
    arrow(d, 85, 75, 85, 110)
    d.add(String(250, 158, 'Real-Time Testing Workflow', fontSize=10, textAnchor='middle', fontName='Helvetica-Bold'))
    return d


def diagram_arch():
    d = Drawing(500, 210)
    box(d, 170, 160, 160, 40, 'React SPA Dashboard\n(Vite/Tailwind/Chart.js)', '#eff6ff', '#2563eb', 8, True)
    arrow(d, 250, 160, 250, 140, 'HTTP/WS')
    box(d, 130, 95, 240, 40, 'FastAPI Backend (Uvicorn)\nREST APIs + WebSocket + Auth/Tenant context', '#e0e7ff', '#4f46e5', 8, True)
    arrow(d, 170, 95, 90, 70)
    arrow(d, 250, 95, 250, 70)
    arrow(d, 330, 95, 410, 70)
    box(d, 20, 25, 140, 40, 'AI/ML\nPyTorch Transformer\nscaler + metrics', '#ecfdf5', '#059669', 7.5)
    box(d, 180, 25, 140, 40, 'Data & Pipeline\nSQLite/SQLAlchemy\npreprocess/inference/alerts', '#f1f5f9', '#64748b', 7.5)
    box(d, 340, 25, 140, 40, 'Streaming (optional)\nRedpanda/Kafka\naiokafka consumer', '#fef3c7', '#d97706', 7.5)
    d.add(String(250, 198, 'System Architecture (High Level)', fontSize=10, textAnchor='middle', fontName='Helvetica-Bold'))
    return d


def T(data, colWidths=None, header=True):
    t = Table(data, colWidths=colWidths, repeatRows=1 if header else 0)
    st = [
        ('GRID', (0, 0), (-1, -1), 0.4, colors.HexColor('#cbd5e1')),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 5), ('RIGHTPADDING', (0, 0), (-1, -1), 5),
        ('TOPPADDING', (0, 0), (-1, -1), 4), ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
    ]
    if header:
        st += [('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0b6bcb')),
               ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
               ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold')]
    t.setStyle(TableStyle(st))
    return t


def build():
    out = 'EVcypher_Realtime_Testing_Guide.pdf'
    doc = SimpleDocTemplate(out, pagesize=A4,
                            leftMargin=M, rightMargin=M, topMargin=M, bottomMargin=M,
                            title='EVcypher Real-Time Testing Guide', author='EVcypher')
    story = []
    story.append(Spacer(1, 18 * mm))
    story.append(Paragraph('EVcypher / NEXUS GUARD v2.0', styles['TitleX']))
    story.append(Paragraph('Real-Time Testing Guide with Architecture, Tools & Tech Stack', styles['SubX']))
    story.append(Paragraph(f"Project: Transformer-Based EV Charging Cyberattack Detection &nbsp;|&nbsp; Generated: {datetime.date.today().isoformat()}", styles['SubX']))
    story.append(Spacer(1, 6 * mm))
    story.append(Paragraph('<b>Prototype disclosure:</b> Safe synthetic/simulated telemetry only. No real-world attacks or harmful malware are executed.', styles['SmallX']))
    story.append(PageBreak())

    story.append(Paragraph('1. Project Description', styles['H1X']))
    story.append(Paragraph(
        'EVcypher (NEXUS GUARD v2.0) is an AI-powered cybersecurity monitoring prototype for Electric Vehicle (EV) charging infrastructure. '
        'It ingests multi-modal EV charging telemetry (electrical measurements and OCPP/network protocol signals), extracts cyber-physical features, '
        'and uses a PyTorch Transformer classifier to detect and explain cyber-attack patterns in (near) real time. Results are surfaced in a React SOC-style dashboard with KPIs, station status, alerts, logs, and model insights.',
        styles['BodyX']))
    story.append(Paragraph('<b>Key capabilities</b>', styles['H2X']))
    caps = [
        '5-class detection: NORMAL, DoS ATTACK, DATA TAMPERING, UNAUTHORIZED ACCESS, MALWARE ACTIVITY.',
        '16 engineered cyber-physical features (e.g. voltage/energy deviation, packet/request rates, latency, auth failures, integrity, traffic intensity).',
        'Transformer-based inference with confidence and attention-based explainability; intrusion alerting with severity/response context.',
        'Multi-station monitoring (EV-CS-01..EV-CS-06), tenant-scoped data, REST APIs, and optional Kafka/Redpanda streaming + WebSocket alert push.',
        'Dashboard auto-refresh (polling) and real-time ingestion paths (API inject/simulate/upload, broker stream).'
    ]
    story.append(ListFlowable([ListItem(Paragraph(c, styles['BodyX'])) for c in caps], bulletType='bullet', leftIndent=14))
    story.append(Spacer(1, 2 * mm))
    story.append(diagram_arch())

    story.append(Paragraph('2. Tech Stack &amp; Tools', styles['H1X']))
    story.append(Paragraph('<b>Technology stack</b>', styles['H2X']))
    ts = [
        [Paragraph('<b>Layer</b>', styles['CellH']), Paragraph('<b>Technologies</b>', styles['CellH'])],
        [Paragraph('Backend / API', styles['Cell']), Paragraph('Python 3.x, FastAPI, Uvicorn, Pydantic, python-multipart, python-dotenv', styles['Cell'])],
        [Paragraph('AI / ML', styles['Cell']), Paragraph('PyTorch (Transformer tabular classifier), scikit-learn (scaling/metrics), NumPy, Pandas', styles['Cell'])],
        [Paragraph('Data & Storage', styles['Cell']), Paragraph('SQLite (default) with SQLAlchemy/aiosqlite; tenant-scoped telemetry/alerts/logs/stations; PostgreSQL/asyncpg supported via config', styles['Cell'])],
        [Paragraph('Streaming & Realtime', styles['Cell']), Paragraph('Redpanda (Kafka-compatible), aiokafka consumer, WebSockets (FastAPI) for alert/pipeline/live streams', styles['Cell'])],
        [Paragraph('Frontend', styles['Cell']), Paragraph('React 18, TypeScript, esbuild, Tailwind CSS, Chart.js, Framer Motion, @tanstack/react-query, Lucide icons, Inter + JetBrains Mono', styles['Cell'])],
        [Paragraph('Security / Ops (stack)', styles['Cell']), Paragraph('JWT/passlib, CORS & security headers, rate limiting (slowapi), OpenTelemetry/Prometheus deps; Docker Compose (db/redis/kafka/minio/jaeger/api)', styles['Cell'])],
    ]
    story.append(T(ts, colWidths=[120, 340]))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph('<b>Tools used for development &amp; testing</b>', styles['H2X']))
    tools = [
        [Paragraph('<b>Tool</b>', styles['CellH']), Paragraph('<b>Purpose</b>', styles['CellH'])],
        [Paragraph('Docker / Docker Compose', styles['Cell']), Paragraph('Run Redpanda/Kafka (and optional stack services) locally', styles['Cell'])],
        [Paragraph('rpk (Redpanda CLI)', styles['Cell']), Paragraph('Create/list topics, produce/consume test messages inside the broker container', styles['Cell'])],
        [Paragraph('Python + run_server.py', styles['Cell']), Paragraph('Launch backend, auto-train/load model weights, start Uvicorn', styles['Cell'])],
        [Paragraph('PowerShell / curl / Invoke-RestMethod', styles['Cell']), Paragraph('Call REST APIs, inject telemetry, query analytics/alerts/stations', styles['Cell'])],
        [Paragraph('Python producer (aiokafka)', styles['Cell']), Paragraph('Continuous real-time stream of JSON telemetry to ev.telemetry.raw (e.g. stream_producer_realtime.py)', styles['Cell'])],
        [Paragraph('Browser DevTools (WS)', styles['Cell']), Paragraph('Connect to WebSocket endpoints and observe pushed alert events', styles['Cell'])],
        [Paragraph('Git / Node (npm, esbuild, Tailwind)', styles['Cell']), Paragraph('Source control and frontend build (static assets served by backend)', styles['Cell'])],
    ]
    story.append(T(tools, colWidths=[150, 310]))

    story.append(PageBreak())
    story.append(Paragraph('3. How Real-Time Works', styles['H1X']))
    story.append(Paragraph(
        'Real-time operation means each incoming telemetry event is processed immediately by the AI pipeline and made visible with minimal delay. '
        'In the streaming path, messages flow through the broker to the backend consumer; in all paths, the pipeline infers, persists, and updates state per record.',
        styles['BodyX']))
    story.append(diagram_realtime_flow())
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph('<b>Pipeline stages (per record)</b>', styles['H2X']))
    story.append(diagram_pipeline())
    story.append(Spacer(1, 2 * mm))
    story.append(Paragraph('<b>Observation channels</b>', styles['H2X']))
    obs = [
        [Paragraph('<b>Channel</b>', styles['CellH']), Paragraph('<b>What you get</b>', styles['CellH']), Paragraph('<b>How</b>', styles['CellH'])],
        [Paragraph('Dashboard', styles['Cell']), Paragraph('KPIs, traffic, attack distribution, stations, alerts, logs auto-refresh', styles['Cell']), Paragraph('Browser at http://localhost:8000 (React Query polling, ~5-10s intervals)', styles['Cell'])],
        [Paragraph('REST APIs', styles['Cell']), Paragraph('Current analytics, alerts, stations, logs, health/status', styles['Cell']), Paragraph('GET /api/analytics/overview, /api/alerts, /api/stations, /api/logs, /api/health', styles['Cell'])],
        [Paragraph('WebSocket (alerts)', styles['Cell']), Paragraph('Pushed intrusion alerts when generated', styles['Cell']), Paragraph('ws://localhost:8000/api/ws/alerts/tenant-default', styles['Cell'])],
        [Paragraph('WebSocket (live)', styles['Cell']), Paragraph('Live event stream endpoint', styles['Cell']), Paragraph('ws://localhost:8000/ws', styles['Cell'])],
    ]
    story.append(T(obs, colWidths=[90, 200, 170]))

    story.append(PageBreak())
    story.append(Paragraph('4. How to Test Real-Time (Step by Step)', styles['H1X']))
    story.append(diagram_test_flow())
    story.append(Spacer(1, 2 * mm))

    story.append(Paragraph('4.1 Prerequisites', styles['H2X']))
    story.append(Paragraph('Python 3.x with dependencies (<font face="Courier">pip install -r requirements.txt</font>), Docker Desktop (for Redpanda), and project files. Default tenant: <b>tenant-default</b>.', styles['BodyX']))

    story.append(Paragraph('4.2 Start broker &amp; topic (Kafka/Redpanda)', styles['H2X']))
    story.append(Paragraph('<font face="Courier">docker compose up -d kafka</font><br/>'
                           '<font face="Courier">docker compose exec kafka rpk topic create ev.telemetry.raw -p 1 -r 1</font><br/>'
                           '<font face="Courier">docker compose exec kafka rpk topic list</font>', styles['CodeX']))
    story.append(Paragraph('Broker (host): localhost:9092. Use <font face="Courier">kafka:9092</font> only if the backend runs inside the compose network.', styles['SmallX']))

    story.append(Paragraph('4.3 Start backend with streaming enabled', styles['H2X']))
    story.append(Paragraph('<font face="Courier">$env:ENABLE_REALTIME_WS="true"</font><br/>'
                           '<font face="Courier">$env:KAFKA_BOOTSTRAP_SERVERS="localhost:9092"</font><br/>'
                           '<font face="Courier">$env:KAFKA_TOPIC_TELEMETRY="ev.telemetry.raw"</font><br/>'
                           '<font face="Courier">python run_server.py</font>', styles['CodeX']))
    story.append(Paragraph('Verify startup log: <b>Kafka/Redpanda streaming consumer is ONLINE</b>. Health: <font face="Courier">GET http://localhost:8000/api/health</font>.', styles['BodyX']))

    story.append(Paragraph('4.4 Produce real-time telemetry', styles['H2X']))
    story.append(Paragraph('<b>Option A - single message (rpk):</b>', styles['BodyX']))
    sample = ("""{"tenant_id":"tenant-default","charging_station_id":"EV-CS-01","voltage":231.0,"current":32.1,"power":7.4,"energy_consumed":15.2,"charging_duration":30,"network_packet_count":240,"request_frequency":2.3,"response_time":40,"authentication_status":1,"command_frequency":5,"data_integrity_score":0.99,"protocol_message_type":"OCPP_MeterValues","session_status":"Active","attack_label":"NORMAL"}"""
              """  |  docker compose exec -T kafka rpk topic produce ev.telemetry.raw""")
    story.append(Paragraph(sample.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'), styles['CodeX']))
    story.append(Paragraph('<b>Option B - continuous stream:</b> <font face="Courier">python stream_producer_realtime.py</font> (~1 msg/s). <b>Option C - direct API:</b> <font face="Courier">POST /api/telemetry/inject</font> or <font face="Courier">POST /api/telemetry/simulate</font>. <b>Option D - batch:</b> <font face="Courier">POST /api/telemetry/upload-csv</font>.', styles['BodyX']))

    story.append(Paragraph('4.5 Verify results (real time)', styles['H2X']))
    v = [
        [Paragraph('<b>Check</b>', styles['CellH']), Paragraph('<b>Command / Action</b>', styles['CellH']), Paragraph('<b>Expected</b>', styles['CellH'])],
        [Paragraph('Ingestion live', styles['Cell']), Paragraph('Poll analytics KPIs twice a few seconds apart', styles['Cell']), Paragraph('<font face="Courier">network_events</font> increases', styles['Cell'])],
        [Paragraph('Dashboard', styles['Cell']), Paragraph('Open http://localhost:8000', styles['Cell']), Paragraph('KPIs/charts/stations/alerts refresh automatically', styles['Cell'])],
        [Paragraph('REST state', styles['Cell']), Paragraph('GET /api/analytics/overview, /api/alerts, /api/stations', styles['Cell']), Paragraph('New records, distributions, statuses, alerts', styles['Cell'])],
        [Paragraph('Attack detection', styles['Cell']), Paragraph('Produce anomalous msg (very high request_frequency/network_packet_count/response_time or low data_integrity_score)', styles['Cell']), Paragraph('Alert created, station status/threat indicators update', styles['Cell'])],
        [Paragraph('WS push', styles['Cell']), Paragraph('Connect ws://localhost:8000/api/ws/alerts/tenant-default, then trigger alerting event', styles['Cell']), Paragraph('Receive intrusion_alert JSON message', styles['Cell'])],
    ]
    story.append(T(v, colWidths=[85, 200, 175]))

    story.append(Paragraph('4.6 Useful controls', styles['H2X']))
    story.append(Paragraph('Reset: <font face="Courier">DELETE /api/alerts/clear</font>, <font face="Courier">DELETE /api/logs/clear</font>. '
                           'Stop stream: stop producer process. Stop backend: stop uvicorn/python. Stop broker: <font face="Courier">docker compose stop kafka</font>. '
                           'Consumer group <font face="Courier">nexusguard-inference</font> with <font face="Courier">auto_offset_reset=latest</font> reads new messages after join.', styles['BodyX']))

    story.append(PageBreak())
    story.append(Paragraph('5. Quick Reference', styles['H1X']))
    ref = [
        [Paragraph('<b>Item</b>', styles['CellH']), Paragraph('<b>Value</b>', styles['CellH'])],
        [Paragraph('Dashboard / API base', styles['Cell']), Paragraph('http://localhost:8000', styles['Cell'])],
        [Paragraph('Kafka bootstrap (host)', styles['Cell']), Paragraph('localhost:9092 (service: kafka, admin 9644)', styles['Cell'])],
        [Paragraph('Topic', styles['Cell']), Paragraph('ev.telemetry.raw', styles['Cell'])],
        [Paragraph('Env flags', styles['Cell']), Paragraph('ENABLE_REALTIME_WS=true, KAFKA_BOOTSTRAP_SERVERS, KAFKA_TOPIC_TELEMETRY, KAFKA_CONSUMER_GROUP', styles['Cell'])],
        [Paragraph('Key endpoints', styles['Cell']), Paragraph('/api/health, /api/status, /api/analytics/overview, /api/alerts, /api/stations, /api/logs, /api/telemetry/inject|simulate|upload-csv', styles['Cell'])],
        [Paragraph('WebSockets', styles['Cell']), Paragraph('/ws, /api/ws/alerts/{tenant_id}, /api/ws/pipeline/{tenant_id} (tenant-default)', styles['Cell'])],
        [Paragraph('Attack classes', styles['Cell']), Paragraph('NORMAL, DoS ATTACK, DATA TAMPERING, UNAUTHORIZED ACCESS, MALWARE ACTIVITY', styles['Cell'])],
        [Paragraph('Stations', styles['Cell']), Paragraph('EV-CS-01 - EV-CS-06 (DC Fast / AC Level 2)', styles['Cell'])],
    ]
    story.append(T(ref, colWidths=[150, 310]))
    story.append(Spacer(1, 4 * mm))
    story.append(Paragraph('<b>Safety note:</b> Prototype evaluation on synthetic/simulated data. Do not use against real infrastructure; no real attacks are performed.', styles['SmallX']))

    doc.build(story)
    print(out)


if __name__ == '__main__':
    build()
