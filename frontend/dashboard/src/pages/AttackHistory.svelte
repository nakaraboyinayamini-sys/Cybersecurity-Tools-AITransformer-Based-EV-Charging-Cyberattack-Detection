<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Badge from '../components/Badge.svelte';
  import Icon from '../components/Icon.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import ChartCanvas from '../components/ChartCanvas.svelte';
  import { theme } from '../lib/theme.js';
  import { chartTheme, baseOptions, FONT } from '../lib/charts.js';
  import { mode, alerts, pushToast } from '../lib/stores.js';
  import { ATTACK_META, DEMO_STATIONS } from '../lib/demo.js';
  import { fmtDateTime, downloadFile, toCsv } from '../lib/format.js';

  const RANGES = [
    { id: '1H',  label: '1 hour',   ms: 3600e3,          bucket: '5m' },
    { id: '24H', label: '24 hours', ms: 86400e3,         bucket: '1h' },
    { id: '7D',  label: '7 days',   ms: 7 * 86400e3,     bucket: '1d' },
    { id: 'ALL', label: 'All data', ms: Infinity,        bucket: '1d' }
  ];
  let rangeId = '24H';
  $: range = RANGES.find((r) => r.id === rangeId) || RANGES[1];

  $: t = chartTheme($theme === 'dark');

  function tsOf(a) {
    const d = new Date(String(a.timestamp).replace(' ', 'T'));
    return isNaN(d) ? null : d.getTime();
  }

  /* Filtered incident set (oldest â†’ newest) */
  $: filtered = $alerts
    .map((a) => ({ ...a, tsMs: tsOf(a) }))
    .filter((a) => a.tsMs !== null && (range.ms === Infinity || Date.now() - a.tsMs <= range.ms))
    .sort((a, b) => a.tsMs - b.tsMs);

  /* ---------------- frequency over time (stacked by class) ---------------- */
  function buildFreq(rows, rg) {
    if (!rows.length) return null;
    const now = Date.now();
    let bucketMs, count, labelFn;
    if (rg.bucket === '5m') {
      bucketMs = 5 * 60e3; count = 12;
      labelFn = (t0) => new Date(t0).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    } else if (rg.bucket === '1h') {
      bucketMs = 3600e3; count = 24;
      labelFn = (t0) => new Date(t0).toLocaleTimeString('en-GB', { hour: '2-digit' });
    } else {
      bucketMs = 86400e3; count = rg.ms === Infinity ? 14 : 7;
      labelFn = (t0) => new Date(t0).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    }
    const start = now - (count - 1) * bucketMs;
    const labels = [];
    const buckets = [];
    for (let i = 0; i < count; i++) {
      const t0 = start + i * bucketMs;
      labels.push(labelFn(t0));
      buckets.push(t0);
    }
    const classes = [...new Set(rows.map((r) => r.detected_attack_type))];
    const datasets = classes.map((cls) => ({
      label: ATTACK_META[cls]?.short || cls,
      backgroundColor: ATTACK_META[cls]?.hex || '#94a3b8',
      data: buckets.map((t0) => rows.filter((r) => r.tsMs >= t0 && r.tsMs < t0 + bucketMs && r.detected_attack_type === cls).length),
      stack: 'atk', borderRadius: 5, maxBarThickness: 24
    }));
    return { labels, datasets };
  }
  $: freq = buildFreq(filtered, range);
  $: freqOpts = {
    ...baseOptions(t, {}),
    scales: {
      x: { stacked: true, grid: { display: false }, ticks: { color: t.tick, font: { family: FONT, size: 9 }, maxRotation: 0 } },
      y: { stacked: true, beginAtZero: true, grid: { color: t.grid }, border: { dash: [4, 4] }, ticks: { color: t.tick, font: { family: FONT, size: 9 }, precision: 0 } }
    }
  };
  $: peak = (() => {
    if (!freq) return null;
    const sums = freq.labels.map((_, i) => freq.datasets.reduce((a, d) => a + (Number(d.data[i]) || 0), 0));
    const mi = sums.indexOf(Math.max(...sums));
    return { label: freq.labels[mi], value: sums[mi] };
  })();

  /* ---------------- category distribution ---------------- */
  function buildDist(rows) {
    const map = {};
    for (const r of rows) map[r.detected_attack_type] = (map[r.detected_attack_type] || 0) + 1;
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }
  $: dist = buildDist(filtered);
  $: donutData = {
    labels: dist.map(([k]) => ATTACK_META[k]?.short || k),
    datasets: [{
      data: dist.map(([, v]) => v),
      backgroundColor: dist.map(([k]) => ATTACK_META[k]?.hex || '#94a3b8'),
      borderColor: $theme === 'dark' ? 'rgba(4,6,13,0.9)' : '#ffffff',
      borderWidth: 3, hoverOffset: 8
    }]
  };
  $: donutOpts = { responsive: true, maintainAspectRatio: false, cutout: '66%', plugins: { legend: { display: false } } };

  /* ---------------- most affected stations ---------------- */
  $: stationRows = (() => {
    const map = {};
    const visited = {};
    for (const r of filtered) {
      map[r.station_id] = (map[r.station_id] || 0) + 1;
      (visited[r.station_id] = visited[r.station_id] || new Set()).add(r.detected_attack_type);
    }
    return Object.entries(map)
      .map(([id, count]) => ({ id, count, classes: [...visited[id]] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  })();
  $: stationMax = Math.max(1, ...stationRows.map((s) => s.count));

  /* ---------------- source IP analysis ----------------
     The detection backend does NOT attribute source IPs to alerts.
     In LIVE mode we show 'â€”' instead of inventing values.
     In DEMO mode, deterministically synthesized IPs are shown and labelled. */
  function srcIpOf(a) {
    if ($mode === 'demo') {
      let h = 0;
      const key = String(a.id) + String(a.station_id);
      for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 9973;
      return `203.0.113.${(h % 240) + 2}`;
    }
    return 'â€”';
  }
  $: sourceRows = (() => {
    const map = {};
    for (const r of filtered) {
      const ip = srcIpOf(r);
      map[ip] = (map[ip] || { count: 0, stations: new Set() });
      map[ip].count++;
      map[ip].stations.add(r.station_id);
    }
    return Object.entries(map)
      .map(([ip, v]) => ({ ip, count: v.count, stations: [...v.stations] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  })();
  $: sourceTotal = filtered.length;

  /* ---------------- header stat strip ---------------- */
  $: crit = filtered.filter((a) => a.severity === 'CRITICAL').length;

  /* ---------------- CSV export ---------------- */
  function exportCsv() {
    const headers = [
      { label: 'Alert ID', key: 'id' },
      { label: 'Timestamp', key: 'timestamp' },
      { label: 'Attack Type', get: (a) => ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type },
      { label: 'Severity', key: 'severity' },
      { label: 'Station', key: 'station_id' },
      { label: 'Confidence (%)', key: 'confidence_score' },
      { label: 'Status', key: 'status' },
      { label: 'Source IP (attribution)', get: (a) => srcIpOf(a) }
    ];
    downloadFile('evshield_attack_history.csv', toCsv([...filtered].reverse(), headers));
    pushToast('info', 'Export ready', `attack_history.csv â€” ${filtered.length} rows for ${range.label.toLowerCase()}.`);
  }
</script>

<PageHeader subtitle="Historical intrusion analytics across the alert feed Â· filterable & exportable">
  <button class="btn btn-ghost btn-xs" on:click={exportCsv}><Icon name="download" size={12} /> Export CSV</button>
  {#if $mode === 'demo'}<span class="badge sev-medium">Synthetic feed</span>{:else}<span class="badge sev-ok">Backend alert history</span>{/if}
</PageHeader>

<!-- date range chips -->
<div class="flex flex-wrap items-center gap-2">
  {#each RANGES as r (r.id)}
    <button class={`btn btn-xs ${rangeId === r.id ? 'btn-primary' : 'btn-soft'}`}
            on:click={() => (rangeId = r.id)}>
      <Icon name="calendar-days" size={11} /> {r.label}
    </button>
  {/each}
  <span class="chip ml-auto"><Icon name="clock" size={11} /> {filtered.length} incidents in range</span>
</div>

{#if filtered.length === 0}
  <div class="panel mt-4">
    <EmptyState icon="chart-line" title="No incidents in this time window"
      desc="Widen the date range, or await new detections. In DEMO mode synthetic alerts span roughly the last 70 minutes." />
  </div>
{:else}
  <!-- stat strip -->
  <div class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 stagger">
    <div class="panel p-4">
      <div class="section-label mb-1">Total incidents</div>
      <div class="num text-2xl txt-1">{filtered.length}</div>
      <div class="mono mt-1 text-[9.5px] txt-3">{range.label}</div>
    </div>
    <div class="panel p-4">
      <div class="section-label mb-1">Critical severity</div>
      <div class="num text-2xl" style="color: {crit ? 'var(--ac-red)' : 'var(--ac-emerald)'}">{crit}</div>
      <div class="mono mt-1 text-[9.5px] txt-3">{Math.round((crit / filtered.length) * 100)}% of interval</div>
    </div>
    <div class="panel p-4">
      <div class="section-label mb-1">Peak interval</div>
      <div class="num text-2xl txt-1 truncate" title={peak?.label}>{peak?.value}</div>
      <div class="mono mt-1 text-[9.5px] txt-3">max per bucket Â· {peak?.label}</div>
    </div>
    <div class="panel p-4">
      <div class="section-label mb-1">Most-hit station</div>
      <div class="num text-2xl txt-1 truncate">{stationRows[0]?.id || 'â€”'}</div>
      <div class="mono mt-1 text-[9.5px] txt-3">{stationRows[0]?.count || 0} detections</div>
    </div>
  </div>

  <!-- charts -->
  <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
    <Panel title="Attack frequency over time" subtitle={`Bucketed by ${range.bucket} Â· stacked per attack class`} accent="var(--ac-cyan)" eye class="xl:col-span-2">
      {#if freq}
        <ChartCanvas type="bar" data={freq} options={freqOpts} height={252} />
      {:else}
        <EmptyState icon="chart-bar" title="No data" />
      {/if}
    </Panel>

    <Panel title="Category distribution" subtitle="Share per detected attack class" accent="var(--ac-red)">
      <div class="flex flex-col items-center gap-4 sm:flex-row">
        <div class="relative h-[150px] w-[150px] flex-none">
          <ChartCanvas type="doughnut" data={donutData} options={donutOpts} height={150} />
          <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span class="num text-[21px] txt-1">{filtered.length}</span>
            <span class="section-label">events</span>
          </div>
        </div>
        <div class="flex w-full min-w-0 flex-col gap-1.5">
          {#each dist as [k, v] (k)}
            <div class="flex items-center gap-2 rounded-lg px-2 py-1.5" style="background: var(--surface-2); border: 1px solid var(--border);">
              <span class="h-2 w-2 flex-none rounded-full" style={`background:${ATTACK_META[k]?.hex || '#94a3b8'};`}></span>
              <span class="mono flex-1 truncate text-[10.5px] txt-2">{ATTACK_META[k]?.label || k}</span>
              <span class="mono text-[11px] font-bold txt-1">{v}</span>
              <span class="mono w-10 text-right text-[9.5px] txt-3">{Math.round((v / filtered.length) * 100)}%</span>
            </div>
          {/each}
        </div>
      </div>
    </Panel>
  </div>

  <!-- stations + sources -->
  <div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
    <Panel title="Most affected stations" subtitle="Detections per charging terminal" accent="var(--ac-amber)">
      <div class="flex flex-col gap-3.5">
        {#each stationRows as s (s.id)}
          <div>
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <span class="mono flex items-center gap-2 text-[11px] font-bold txt-1">
                <Icon name="plug-zap" size={12} /> {s.id}
              </span>
              <span class="num text-[12px]" style="color: var(--ac-amber)">{s.count}</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style={`width: ${(s.count / stationMax) * 100}%; --pf: linear-gradient(90deg, var(--ac-amber), var(--ac-red));`}></div>
            </div>
            <div class="mono mt-1 flex flex-wrap gap-1">
              {#each s.classes as c (c)}
                <span class="rounded px-1.5 py-0.5 text-[9px]" style={`color:${ATTACK_META[c]?.hex}; background: color-mix(in srgb, ${ATTACK_META[c]?.hex} 10%, transparent);`}>{ATTACK_META[c]?.short || c}</span>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    </Panel>

    <Panel title="Source IP analysis"
           subtitle={$mode === 'demo' ? 'SIMULATED attribution â€” deterministic demo values, not real network capture' : 'Not attributed by the backend â€” shown as â€”'}
           accent="var(--ac-violet)">
      {#if $mode === 'demo'}
        <div class="rounded-xl overflow-hidden" style="border: 1px solid var(--border);">
          <table class="tbl">
            <thead><tr><th>Source IP</th><th class="text-right">Incidents</th><th class="text-right">Share</th></tr></thead>
            <tbody>
              {#each sourceRows as s (s.ip)}
                <tr>
                  <td class="txt-1">{s.ip}</td>
                  <td class="text-right" style="color: var(--ac-violet)">{s.count}</td>
                  <td class="text-right txt-3">{Math.round((s.count / sourceTotal) * 100)}%</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p class="mono mt-2.5 flex items-start gap-1.5 text-[9.5px] txt-3">
          <Icon name="info" size={11} />
          Demo IPs are derived deterministically from alert IDs for illustration â€” they are not measured network addresses.
        </p>
      {:else}
        <div class="rounded-xl overflow-hidden" style="border: 1px solid var(--border);">
          <table class="tbl">
            <thead><tr><th>Source IP</th><th class="text-right">Incidents</th></tr></thead>
            <tbody>
              <tr><td class="txt-1">â€”</td><td class="text-right txt-3">not attributed</td></tr>
            </tbody>
          </table>
        </div>
        <p class="mono mt-2.5 flex items-start gap-1.5 text-[9.5px] txt-3">
          <Icon name="info" size={11} />
          The detection pipeline's alert schema has no source-IP field. The dashboard will render real attribution once a mitigation/forensics backend supplies it.
        </p>
      {/if}
    </Panel>
  </div>

  <!-- incident timeline -->
  <Panel title="Security incident timeline" subtitle="Newest detections first Â· {filtered.length} in range" accent="var(--ac-blue)" eye>
    <div class="relative pl-7" style="max-height: 420px; overflow-y: auto;">
      <div class="timeline-line"></div>
      {#each [...filtered].reverse().slice(0, 40) as a (a.id + a.tsMs)}
        <div class="relative mb-3.5">
          <span class="absolute -left-[22.5px] top-1.5 z-10 h-3 w-3 rounded-full"
                style={`background: ${ATTACK_META[a.detected_attack_type]?.hex || '#94a3b8'}; box-shadow: 0 0 10px color-mix(in srgb, ${ATTACK_META[a.detected_attack_type]?.hex || '#94a3b8'} 60%, transparent);`}></span>
          <div class="flex flex-wrap items-center gap-2">
            <span class="mono text-[11.5px] font-bold txt-1">{a.id}</span>
            <Badge sev={a.severity?.toLowerCase()} label={a.severity} />
            <span class="mono text-[10.5px]" style={`color: ${ATTACK_META[a.detected_attack_type]?.hex || 'var(--text-2)'}`}>{ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type}</span>
            <span class="chip">{a.station_id}</span>
            <span class="num text-[11px]" style="color: var(--ac-emerald)">{Number(a.confidence_score ?? 0).toFixed(1)}%</span>
            <span class="mono ml-auto text-[9.5px] txt-3">{fmtDateTime(a.timestamp)}</span>
          </div>
          <div class="mono mt-0.5 text-[10px] txt-3">{a.triggered_features}</div>
        </div>
      {/each}
    </div>
  </Panel>
{/if}
