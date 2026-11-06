<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import KpiCard from '../components/KpiCard.svelte';
  import Badge from '../components/Badge.svelte';
  import Skeleton from '../components/Skeleton.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import Icon from '../components/Icon.svelte';
  import ChartCanvas from '../components/ChartCanvas.svelte';
  import { theme } from '../lib/theme.js';
  import { chartTheme, baseOptions, FONT } from '../lib/charts.js';
  import { mode, overview, kpiHistory, alerts } from '../lib/stores.js';
  import { extractKpis, kpiDelta, refreshOverview } from '../lib/live.js';
  import { navigate } from '../lib/router.js';
  import { ATTACK_META, TAXONOMY } from '../lib/demo.js';
  import { fmtTime, fmtNum, timeAgo } from '../lib/format.js';

  $: kpis = $overview ? extractKpis($overview, $mode) : null;
  $: deltaFor = (key) => kpiDelta($kpiHistory[key]);
  $: trendFor = (key, colorVar) => ($kpiHistory[key] || []);

  $: t = chartTheme($theme === 'dark');

  /* ---- traffic chart (recent series) ---- */
  $: series = $overview?.recent_traffic_series || [];
  $: trafficData = series.length ? {
    labels: series.map((s, i) => `T-${series.length - i}`),
    datasets: [
      {
        label: 'Requests / s',
        data: series.map((s) => Number(s.request_frequency) || 0),
        borderColor: $theme === 'dark' ? '#4da3ff' : '#0f62fe',
        backgroundColor: $theme === 'dark' ? 'rgba(77,163,255,0.14)' : 'rgba(15,98,254,0.09)',
        borderWidth: 2, pointRadius: series.length > 30 ? 0 : 3, tension: 0.4, fill: true, yAxisID: 'y'
      },
      {
        label: 'Latency (ms)',
        data: series.map((s) => Number(s.response_time) || 0),
        borderColor: $theme === 'dark' ? '#fb7185' : '#d92d20',
        backgroundColor: 'transparent',
        borderWidth: 2, pointRadius: 0, tension: 0.4, yAxisID: 'y1'
      }
    ]
  } : null;

  $: trafficOptions = baseOptions(t, { legend: true, y2: true, maxX: 10, override: {
    plugins: {
      legend: { display: true, position: 'top', align: 'end', labels: { color: t.legend, font: { family: FONT, size: 10 }, boxWidth: 10, boxHeight: 10, usePointStyle: true, pointStyle: 'line' } },
      tooltip: { backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, borderWidth: 1, titleColor: t.title, bodyColor: t.legend, titleFont: { family: FONT, size: 11 }, bodyFont: { family: FONT, size: 10 }, padding: 10 }
    }
  }});

  /* ---- attack distribution ---- */
  $: dist = $overview?.attack_distribution || null;
  $: distEntries = dist ? Object.entries(dist).filter(([, v]) => v > 0) : [];
  $: distTotal = distEntries.reduce((a, [, v]) => a + v, 0) || 1;
  $: donutData = {
    labels: distEntries.map(([k]) => ATTACK_META[k]?.short || k),
    datasets: [{
      data: distEntries.map(([, v]) => v),
      backgroundColor: distEntries.map(([k]) => ATTACK_META[k]?.hex || '#94a3b8'),
      borderColor: $theme === 'dark' ? 'rgba(4,6,13,0.9)' : '#ffffff',
      borderWidth: 3, hoverOffset: 10
    }]
  };
  $: donutOptions = {
    responsive: true, maintainAspectRatio: false, cutout: '72%',
    animation: { duration: 700 },
    plugins: { legend: { display: false }, tooltip: { backgroundColor: t.tooltipBg, borderColor: t.tooltipBorder, borderWidth: 1, titleColor: t.title, bodyColor: t.legend, padding: 10, titleFont: { family: FONT }, bodyFont: { family: FONT, size: 10 } } }
  };

  /* ---- severity split ---- */
  $: severityCounts = (() => {
    const counts = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 };
    for (const a of $alerts) counts[a.severity] = (counts[a.severity] || 0) + 1;
    return counts;
  })();

  $: sevBars = [
    { label: 'Critical', key: 'CRITICAL', color: 'var(--ac-red)', value: severityCounts.CRITICAL },
    { label: 'High', key: 'HIGH', color: 'var(--ac-orange)', value: severityCounts.HIGH },
    { label: 'Medium', key: 'MEDIUM', color: 'var(--ac-amber)', value: severityCounts.MEDIUM },
    { label: 'Low', key: 'LOW', color: 'var(--ac-slate)', value: severityCounts.LOW }
  ];
  $: sevMax = Math.max(1, ...sevBars.map((b) => b.value));

  /* ---- stations mini list ---- */
  $: stations = $overview?.stations || [];

  $: alertsFeed = $alerts.slice(0, 6);

  async function retest() { await refreshOverview(); }
</script>

<PageHeader title="Security Operations Overview" subtitle="Aggregated status of charging infrastructure, network telemetry and the Transformer classifier.">
  <button class="btn btn-ghost btn-xs" on:click={retest}>
    <Icon name="refresh-cw" size={12} /> Refresh snapshot
  </button>
  {#if $mode === 'demo'}
    <span class="badge sev-medium">Synthetic feed</span>
  {:else}
    <span class="badge sev-ok">Live backend data</span>
  {/if}
</PageHeader>

<!-- KPI row -->
{#if !kpis}
  <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 stagger">
    {#each Array(6) as _, i}<div class="skeleton h-[118px] rounded-2xl"></div>{/each}
  </div>
{:else}
  <div class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6 stagger">
    {#each kpis as k (k.key)}
      <KpiCard
        label={k.label}
        value={k.value}
        icon={k.icon}
        colorVar={k.color.replace('var(--ac-', '').replace(')', '')}
        delta={deltaFor(k.key)}
        trend={trendFor(k.key)}
        unavailable={k.unavailable}
      />
    {/each}
  </div>
{/if}

<!-- Row: traffic + attack distribution -->
<div class="mt-5 grid grid-cols-1 gap-4 xl:grid-cols-3">
  <Panel title="Network telemetry â€” request frequency & latency"
         subtitle="Last {series.length || 0} ingested telemetry events Â· {' '}{series[series.length - 1] ? fmtTime(series[series.length - 1].timestamp) : 'â€”'}"
         accent="var(--ac-cyan)" eye>
    <div slot="right">
      <span class="chip"><span class="status-dot dot-cyan" style="width:6px;height:6px;"></span> stream</span>
    </div>
    {#if series.length === 0}
      <EmptyState icon="chart-line" title="No telemetry yet" desc="Inject an event from Threat Detection â€” the live stream fills within seconds." />
    {:else}
      <ChartCanvas type="line" data={trafficData} options={trafficOptions} height={252} />
    {/if}
  </Panel>

  <Panel title="Attack classification mix" subtitle="Predictions across all classified telemetry" accent="var(--ac-red)">
    {#if !dist}
      <div class="skeleton h-[252px] rounded-xl"></div>
    {:else}
      <div class="flex flex-col items-center gap-4 sm:flex-row">
        <div class="relative h-[168px] w-[168px] flex-none">
          <ChartCanvas type="doughnut" data={donutData} options={donutOptions} height={168} />
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span class="num text-[22px]" style="color: var(--text-1)">{fmtNum(distTotal)}</span>
            <span class="section-label">events</span>
          </div>
        </div>
        <div class="flex w-full min-w-0 flex-col gap-1.5">
          {#each distEntries as [k, v] (k)}
            <div class="flex items-center gap-2 rounded-lg px-2 py-1.5" style="background: var(--surface-2); border: 1px solid var(--border);">
              <span class="h-2 w-2 flex-none rounded-full" style={`background:${ATTACK_META[k]?.hex || '#94a3b8'};`}></span>
              <span class="mono flex-1 truncate text-[10.5px] txt-2">{ATTACK_META[k]?.label || k}</span>
              <span class="mono text-[11px] font-bold txt-1">{v}</span>
              <span class="mono w-10 text-right text-[9.5px] txt-3">{Math.round((v / distTotal) * 100)}%</span>
            </div>
          {:else}
            <div class="p-3 text-center font-mono text-[10.5px] txt-3">No events classified yet.</div>
          {/each}
        </div>
      </div>
    {/if}
  </Panel>
</div>

<!-- Row: severity / alerts feed / station status -->
<div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
  <Panel title="Threat severity breakdown" subtitle="Alert queue by severity" accent="var(--ac-amber)">
    <div class="flex flex-col gap-3.5">
      {#each sevBars as b (b.key)}
        <div>
          <div class="mb-1.5 flex items-center justify-between">
            <span class="mono flex items-center gap-2 text-[10.5px] txt-2">
              <span class="badge {b.key === 'CRITICAL' ? 'sev-critical' : b.key === 'HIGH' ? 'sev-high' : b.key === 'MEDIUM' ? 'sev-medium' : 'sev-low'}" style="animation: none;">{b.label}</span>
            </span>
            <span class="num text-[13px]" style={`color: ${b.color}`}>{b.value}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style={`width: ${(b.value / sevMax) * 100}%; --pf: ${b.color}`}></div>
          </div>
        </div>
      {/each}
      <button class="btn btn-ghost btn-xs mt-1 w-full" on:click={() => navigate('alerts')}>
        Open Alerts Center <Icon name="arrow-right" size={12} />
      </button>
    </div>
  </Panel>

  <Panel title="Recent intrusion alerts" subtitle="Highest-priority incidents first" accent="var(--ac-red)">
    {#if alertsFeed.length === 0}
      <EmptyState icon="shield-check" title="No active intrusion alerts" desc="System nominal. Alerts stream in when detections trigger." />
    {:else}
      <div class="flex flex-col gap-2">
        {#each alertsFeed as a (a.id)}
          <button class="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-transform hover:translate-x-1"
                  style={`background: var(--surface-2); border: 1px solid ${a.severity === 'CRITICAL' ? 'color-mix(in srgb, var(--ac-red) 30%, transparent)' : 'var(--border)'};`}
                  on:click={() => navigate('alerts')}>
            <span class="status-dot {a.severity === 'CRITICAL' ? 'dot-red' : a.severity === 'HIGH' ? 'dot-amber' : 'dot-slate'}"></span>
            <span class="min-w-0 flex-1">
              <span class="mono block truncate text-[11px] font-bold txt-1">{a.id} Â· {ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type}</span>
              <span class="mono block truncate text-[10px] txt-3">{a.station_id} Â· {timeAgo(a.timestamp)}</span>
            </span>
            <span class="num text-[12px]" style="color: var(--ac-emerald)">{Number(a.confidence_score ?? a.confidence).toFixed(0)}%</span>
          </button>
        {/each}
      </div>
    {/if}
  </Panel>

  <Panel title="Charging station status" subtitle="Live physical & security state" accent="var(--ac-emerald)">
    <div class="flex flex-col gap-2">
      {#if stations.length === 0}
        <div class="skeleton h-[210px] rounded-xl"></div>
      {:else}
        {#each stations as st (st.id)}
          <button class="flex items-center gap-3 rounded-xl px-3 py-2 text-left transition-transform hover:translate-x-1"
                  style="background: var(--surface-2); border: 1px solid var(--border);"
                  on:click={() => navigate('stations')}>
            <span class="status-dot {st.status === 'UNDER_ATTACK' ? 'dot-red' : st.status === 'SUSPICIOUS' ? 'dot-amber' : 'dot-emerald'}"></span>
            <span class="mono w-[68px] flex-none text-[11px] font-bold txt-1">{st.id}</span>
            <span class="min-w-0 flex-1 truncate text-[10.5px] txt-3">{(st.name || '').split('â€”')[0]}</span>
            <span class="mono flex-none text-[10.5px]" style="color: var(--ac-cyan)">{Number(st.current_power || 0).toFixed(0)} kW</span>
          </button>
        {/each}
      {/if}
    </div>
  </Panel>
</div>

<!-- honesty footer strip -->
<div class="mono mt-4 flex items-center justify-center gap-2 text-[10px] txt-3">
  <Icon name="info" size={12} />
  {$mode === 'demo'
    ? 'DEMO MODE â€” dashboards render synthetic data for demonstration purposes.'
    : 'LIVE MODE â€” values aggregate in real time from the FastAPI telemetry pipeline.'}
</div>
