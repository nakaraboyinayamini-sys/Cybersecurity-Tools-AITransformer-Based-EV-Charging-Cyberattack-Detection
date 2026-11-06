# EV Shield AI — Interface Design System

Enterprise operations console for EV-charging cyberattack detection.
Light-first, calm, paper-and-ink. Crafted for operators at workstations,
not marketing.

## Identity & intent

- **Human:** SOC / grid-security analyst on shift. Opens the console after an
  alert fires; scans calm surfaces, confirms at a glance, acts via explicit
  commands.
- **Feel:** matte paper control room. Dense, quiet, high-contrast text.
  One accent; color means something; nothing decorative.
- **Domain language:** EVSE, OCPP, kWh, ramp rate, feeder, SCADA runbook,
  telemetry, dossier, alert.
- **Signature:** the *blueprint dot-matrix* (22px radial grid behind the app
  shell, fading at the edges) + single carbon accent bar on the active sidebar
  item.

## Type (IBM Plex family, self-hosted via @fontsource)

| Role | Family | Notes |
|---|---|---|
| UI text, labels, buttons, tables | IBM Plex Sans | 400/500/600/700 |
| Data, identifiers, timestamps, KPIs | IBM Plex Mono | tabular-nums everywhere |
| Headings | IBM Plex Sans 600–700, **−0.018em tracking** | `text-wrap: balance` |
| Labels (section captions) | IBM Plex Mono 10px, 0.14–0.16em tracked uppercase | `txt-3` |

Type scale (from 14px body, 1.25 ratio): 11 caption / 14 body / **16 panel
headings** / 18 subhead / 22 section / 28 KPI hero.

## Palette (light default)

| Token | Value | Use |
|---|---|---|
| `--bg-0` | `#e9edf3` | app canvas |
| `--bg-1` | `#f4f6fa` | sidebar / topbar / sticky chrome |
| `--surface` | `#ffffff` | panels (dominant) |
| `--surface-2` | `#f2f5fa` | chips, soft hover rows |
| `--surface-3` / `--surface-dim` | `#e6ecf4` | inputs (inset), tracks, skeleton |
| `--border` | `#dde4ed` | card hairlines |
| `--border-strong` | `#c6d0de` | control outlines |
| `--text-1/2/3/4` | `#0e1e33 / #3b4c64 / #66788f / #9aa9bd` | 4-level text |
| `--ac-cyan` (brand) | `#0f62fe` | actions, selection, live accents |
| `--ac-blue` | `#2557d6` | secondary blue |

Status semantics (contrast-checked on white):
`ok #0e7a5f · warn #b45309 · high #c2410c · critical #d92d20`
Categorical chart series reuse the same family — never introduce a sixth hue.

Dark theme = same one-hue family (slate blue), lightness steps only
(`#090d17 → #111a2c → #16203a → #1d2843`), accents desaturated.

## Depth strategy — pick ONE: hairline + soft ambient

Enterprise flat-plus-elevation: 1px `--border` defines cards; elevation is a
whisper — `var(--shadow-card) = ring(rgba(14,30,51,.05)) + 0 1px 2px + long
soft cast`. No gradients on fills; no glows; no colored shadows.
Gridlines only via the ambient dot-matrix (never inside panels).

## Components & decisions

- **Radius scale** — 7px chips/kbd, 8px controls, 10–12px menus/tooltips,
  14px panels, 999px only for switch/pill toggles.
- **Buttons** — sans type; primary = solid carbon blue, white; ghost = outlined
  carbon; danger = solid `#d92d20`; pressed scale(0.98).
- **Panels** — white, hairline, 14px radius; section heading = mono caption +
  status word; optional 2px top accent line (single accent, static, 12px insets).
- **Tables** — sticky mono-caps header on `--surface-2`; 12px sans rows;
  zebra = none; hover = faint carbon tint; `num-cell` tabular mono.
- **Badges/chips** — filled tint + dark semantic text (light) / tinted border
  layers (dark); no neon.
- **Focus** — 2px carbon outline, 2px offset, always visible.
- **Selection** — carbon at 20%.
- **Elevation** — dropdowns/tooltips above panel level; modals on `bg0-70%`
  scrim (never pure black).

## Signature & rejections

- ✓ Blueprint dot-matrix backdrop (radial 22px, edge-faded).
- ✓ One carbon accent, used to mean *selection/action/live*, never decoration.
- ✗ Neon-on-slate first impression, aurora gradients, glow shadows,
  gradient-swept panels, pastel categorical rainbows, purple bias everywhere.

## Consistency check before changing UI

1. Does every color trace to a token above (or status/series semantics)?
2. Are data numbers tabular mono? Are captions mono-uppercase tracked?
3. If interactive: hover + focus-visible + active + disabled states present?
4. Empty / loading (skeleton) / error states designed?
5. Does deleting decorative color make the hierarchy worse? If not, delete it.

## Accessibility bar

WCAG AA on body text (≥ 4.5:1 on all surfaces), ≥ 7:1 preferred for KPIs;
critical-red only for meaning; status never color-alone (icon + label always).
`prefers-reduced-motion` respected globally; ambient backdrop toggleable.
