# EV Shield AI — SOC Dashboard (Svelte)

Premium, production-quality Security Operations Center dashboard for the
**Transformer-based EV Charging Cyberattack Detection** prototype.

Replaces/augments the legacy CDN-React dashboard (`frontend/templates` +
`frontend/static`). The backend serves this build automatically at `/`
once `dist/` exists.

## Stack

| Layer     | Tech                                              |
|-----------|---------------------------------------------------|
| UI        | Svelte 5 (legacy syntax) · hash router (no router lib) |
| Build     | Vite 6                                            |
| Styling   | Tailwind CSS v4 (`@tailwindcss/vite`) + dual-token design system (`src/app.css`) |
| Charts    | Chart.js 4 (theme-aware, re-rendered on theme switch) |
| Icons     | Inline Lucide path data (`src/lib/icons.js`) — no icon runtime |

## Design system

Enterprise-clean, **light-first** (dual theme; dark available in Settings):

- **Type:** IBM Plex Sans (UI) / IBM Plex Mono (data, labels, identifiers), loaded
  via `@fontsource` — fully offline-capable, no CDN dependency.
- **One brand accent:** carbon blue `#0f62fe`; every other hue is reserved for
  status semantics (success/warning/critical) or categorical chart series
  (attack classes) — never decoration.
- **Light-first palette:** cool paper canvas → white cards → blue accent; faint
  blueprint dot-matrix backdrop; hairline borders; layered soft shadows.
- **Four text levels:** ink → supporting → metadata → disabled; tabular
  numerals (`font-variant-numeric: tabular-nums`) in all data views.
- `.interface-design/system.md` records the tokens, elevation strategy,
  hierarchy and component decisions for future sessions.

## Run

### Development

```bash
cd frontend/dashboard
npm install
npm run dev
```

Open `http://localhost:<port>` (Vite prints it). `/api` and `/ws` are proxied
to `http://localhost:8000` (see `vite.config.js`).

Start the FastAPI backend from the project root for LIVE mode:

```bash
python run_server.py
```

- **LIVE mode** — backend detected: REST (`/api/analytics/overview`,
  `/api/stations`, `/api/alerts`, `/api/logs`, `/api/model/info`,
  `/api/telemetry/simulate`) + WebSocket stream (`/ws`, one real
  pipeline-evaluated telemetry event every ~2s).
- **DEMO / SIMULATION mode** — backend unreachable: a clearly-labelled local
  simulation engine mirrors the exact backend event schema, so every page
  works and every synthetic value is disclosed in the amber banner. Tunable
  in *Settings → Simulation* (pace + attack rate).

### Production / served by backend

```bash
cd frontend/dashboard
npm run build          # → dist/
```

Then start the backend — `GET /` serves this dashboard, `/assets` serves its
static build. The legacy template stays available as a fallback when `dist/`
is missing.

## Pages

| Route       | Page                  | Highlights |
|-------------|-----------------------|------------|
| `#/overview` | Overview             | 6 live KPI cards (trend + Δ%), traffic chart, class mix donut, severity bars, station status |
| `#/network`  | Live Network Monitoring | streaming packet table, traffic envelope, protocol donut, bandwidth gauge, rule-based anomaly chips |
| `#/threats`  | Threat Detection     | Transformer classification hero (confidence ring — explicitly **not** accuracy), softmax distribution, attention explainability, 5-stage pipeline trace, attack injection buttons |
| `#/stations` | EV Charging Stations | SVG topology + station cards + detail drawer with per-station injection |
| `#/model`    | AI Model Analytics   | real backend evaluation (confusion matrix, loss curves, per-class); baseline SVM/LSTM/CNN shown as **"not benchmarked by backend"** in live mode, simulated only in DEMO |
| `#/alerts`   | Security Alerts      | severity tabs, search/filter, detail modal, investigate/resolve workflow (local session log), IP blocking **gated** behind an authorized mitigation endpoint (Settings) |
| `#/history`  | Attack History       | date-range chips, stacked frequency chart, category donut, most-affected stations, source-IP analysis ('—' in live mode — never invented), incident timeline, CSV |
| `#/reports`  | Reports              | builder + preview, CSV export, PDF via browser print |
| `#/settings` | Settings             | theme, ambient FX, backend URLs + retest, simulation tuning, toast thresholds, mitigation config, about |

## Honesty rules (important)

- Model **confidence ≠ accuracy** — labelled explicitly.
- DEMO mode data is synthetic and always announced (banner + badges).
- Blocked-connection counts and source-IP attribution render as `—` in LIVE
  mode unless a mitigation/forensics backend provides them.
- Baseline model benchmarks (SVM/LSTM/CNN) exist **only** in DEMO mode, marked
  "simulated"; the backend does not benchmark them.

## Directory structure

```
src/
├── App.svelte           # shell: sidebar+topbar+router+demo banner+toasts
├── main.js · app.css    # mount · dual-theme design system
├── lib/
│   ├── live.js          # REST+WS layer, DEMO engine, KPI extraction, search index
│   ├── demo.js          # simulation world mirroring backend schema
│   ├── api.js           # typed REST client (never throws)
│   ├── stores.js        # writable/derived state, toasts, alert workflow
│   ├── router.js · theme.js · settings.js · format.js · charts.js · icons.js
├── components/          # Panel, KpiCard, ChartCanvas, Sparkline, ConfidenceRing,
│                        # Modal, Toasts, Sidebar, Topbar, Skeleton, EmptyState, …
└── pages/               # the 9 routes above
```
