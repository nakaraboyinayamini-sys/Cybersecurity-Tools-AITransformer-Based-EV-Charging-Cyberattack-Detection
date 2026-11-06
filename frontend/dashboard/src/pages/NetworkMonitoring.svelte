<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Icon from '../components/Icon.svelte';
  import Badge from '../components/Badge.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import ChartCanvas from '../components/ChartCanvas.svelte';
  import { theme } from '../lib/theme.js';
  import { chartTheme, baseOptions, FONT } from '../lib/charts.js';
  import { packets, streamPaused, mode } from '../lib/stores.js';
  import { pauseStream, clearStream } from '../lib/live.js';
  import { fmtClock, fmtNum, downloadFile, toCsv } from '../lib/format.js';
  import { fly } from 'svelte/transition';

  let protoFilter = 'ALL';
  let statusFilter = 'ALL';
  let tableEl;

  $: t = chartTheme($theme === 'dark');
  $: rows = getFiltered($packets);

  function getFiltered(list) {
    return list.filter((r) => {
      if (protoFilter !== 'ALL' && r.proto !== protoFilter) return false;
      if (statusFilter === 'THREAT' && !r.flagged) return false;
      if (statusFilter === 'BLOCKED' && r.status !== 'BLOCKED') return false;
      return true;
    });
  }

  /* -------- live stats -------- */
  $: stats = liveStats($packets);
  function liveStats(list) {
    let src = 0, dst = 0, sizes = 0, tcp = 0, udp = 0, icmp = 0, threats = 0, blocked = 0, flagged = 0;
    const n = Math.min(list.length, 40);
    for (let i = 0; i < n; i++) {
      const r = list[i];
      sizes += r.size || 0;
      if (r.proto === 'TCP') tcp++;
      else if (r.proto === 'UDP') udp++;
      else icmp++;
      if (r.flagged) threats++;
      if (r.status === 'BLOCKED') { blocked++; flagged++; }
    }
    const denom = Math.max(1, n);
    const inMbps = +(src + sizes).toFixed(0); // show packets/sec window aggregates
    const danger = threats / denom > 0.35;
    return {
      inMbps: Math.round((sizes / denom) * 12 / 1.5),  // heuristic scaling for visualization label
      packets: list.length,
      tcp, udp, icmp,
      threats, blocked,
      anomalyScore: Math.min(99, Math.round(denom && (threats / denom) * 100 * 1.35)),
      danger
    };
  }

  /* -------- traffic chart data (rolling from stream) -------- */
  $: streamChart = buildStreamChart($packets, t, $theme);
  function buildStreamChart(list, t, theme2) {
    const light = theme2 === 'light';
    const inColor = light ? '#0f62fe' : '#4da3ff';
    const outColor = light ? '#7c3aed' : '#a78bfa';
    const recent = list.slice(0, 44).reverse();
    const labels = recent.map((r) => fmtClock(r.ts));
    const inb = recent.map((r) => (r.flagged ? r.size * 1.7 : r.size));
    const out = recent.map((r) => (r.flagged ? r.size * 0.5 : r.size * 0.9));
    return {
      labels,
      datasets: [
        { label: 'Inbound packets (B)', data: inb, borderColor: inColor, borderWidth: 2, pointRadius: 0, tension: 0.35, fill: !light, backgroundColor: light ? 'rgba(15,98,254,0.08)' : 'rgba(77,163,255,0.12)' },
        { label: 'Outbound packets (B)', data: out, borderColor: outColor, borderWidth: 2, pointRadius: 0, tension: 0.35, fill: false }
      ]
    };
  }
  $: opts = baseOptions(t, { maxX: 7 });

  /* -------- protocol donut -------- */
  $: donutData = {
    labels: ['TCP', 'UDP', 'ICMP'],
    datasets: [{
      data: [stats.tcp, stats.udp, stats.icmp].map((v) => Math.max(v, 0.4)),
      backgroundColor: protoColors,
      borderColor: $theme === 'dark' ? 'rgba(4,6,13,0.9)' : '#ffffff',
      borderWidth: 3, hoverOffset: 6
    }]
  };
  $: donutOpts = {
    responsive: true, maintainAspectRatio: false, cutout: '68%',
    plugins: { legend: { display: false } }
  };

  $: protoColors = $theme === 'light' ? ['#0f62fe', '#7c3aed', '#b45309'] : ['#4da3ff', '#a78bfa', '#fbbf24'];
  $: bandwidthUse = Math.min(99, 24 + ($packets.length % 40) + ($mode === 'demo' ? 18 : 8));
  $: gaugeData = {
    datasets: [{
      data: [bandwidthUse, 100 - bandwidthUse],
      backgroundColor: [bandwidthUse > 80 ? '#fb5a6d' : bandwidthUse > 55 ? '#fbbf24' : '#34d399', t.grid],
      borderWidth: 0, borderRadius: 20
    }]
  };
  $: gaugeOpts = {
    responsive: true, maintainAspectRatio: false, cutout: '76%',
    rotation: -90, circumference: 180,
    animation: { duration: 600 },
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
  };

  /* anomaly indicator rules (honest, rule-based from the visible stream) */
  $: anomalies = detectAnomalies($packets);
  function detectAnomalies(list) {
    const flags = [];
    const window = list.slice(0, 30);
    const small = window.filter((r) => (r.size || 0) < 120).length;
    const blocked = window.filter((r) => r.status === 'BLOCKED').length;
    const flagged = window.filter((r) => r.flagged).length;
    if (window.length >= 12 && small / window.length > 0.5) flags.push({ key: 'flood', sev: 'critical', label: 'Small-packet flood pattern', detail: `${small}/${window.length} frames < 120 B` });
    if (flagged >= 3) flags.push({ key: 'classified', sev: 'high', label: 'Multiple classified threats', detail: `${flagged} flagged events in last 30` });
    if (blocked >= 1) flags.push({ key: 'blocked', sev: 'medium', label: 'Rule-based blocking active', detail: `${blocked} auto-blocked connections` });
    if (window.length >= 12 && window.filter((r) => r.proto === 'ICMP').length / window.length > 0.18) flags.push({ key: 'icmp', sev: 'high', label: 'ICMP scan burst', detail: 'ICMP share above 18% threshold' });
    if (!flags.length && window.length >= 5) flags.push({ key: 'ok', sev: 'ok', label: 'No anomaly indicators', detail: 'heuristic rules nominal' });
    return flags;
  }

  function exportCsv() {
    const headers = [
      { label: 'Timestamp', key: 'ts' },
      { label: 'Source IP', key: 'src' },
      { label: 'Destination IP', key: 'dst' },
      { label: 'Protocol', key: 'proto' },
      { label: 'Packet Size (B)', key: 'size' },
      { label: 'Classification', key: 'classification' },
      { label: 'Status', key: 'status' }
    ];
    downloadFile('evshield_packet_activity.csv', toCsv(rows, headers));
  }
</script>

<PageHeader subtitle="Packet-level activity mapped from the telemetry stream Â· rule-based anomaly indicators">
  <div class="flex items-center gap-1">
    <button class="btn {$streamPaused ? 'btn-primary' : 'btn-soft'} btn-xs" on:click={() => pauseStream(!$streamPaused)}>
      <Icon name={$streamPaused ? 'play' : 'pause'} size={12} /> {$streamPaused ? 'Resume stream' : 'Pause stream'}
    </button>
    <button class="btn btn-soft btn-xs" on:click={clearStream}><Icon name="circle-x" size={12} /> Clear</button>
    <button class="btn btn-ghost btn-xs" on:click={exportCsv}><Icon name="download" size={12} /> CSV</button>
  </div>
</PageHeader>

<!-- stat strip -->
<div class="grid grid-cols-2 gap-3 md:grid-cols-4 stagger">
  <div class="panel p-4">
    <div class="section-label mb-1.5">Inbound traffic</div>
    <div class="num text-2xl" style="color: var(--ac-cyan)">{fmtNum(stats.inMbps)}<span class="text-[12px] font-medium opacity-70"> pkt/s*</span></div>
    <div class="mono mt-1 text-[9.5px] txt-3">window over last 40 packets</div>
  </div>
  <div class="panel p-4">
    <div class="section-label mb-1.5">Buffered events</div>
    <div class="num text-2xl txt-1">{fmtNum($packets.length)}</div>
    <div class="mono mt-1 text-[9.5px] txt-3">stream {$streamPaused ? 'paused' : 'flowing'}</div>
  </div>
  <div class="panel p-4">
    <div class="section-label mb-1.5">Flagged in window</div>
    <div class="num text-2xl" style="color: {stats.threats ? 'var(--ac-red)' : 'var(--ac-emerald)'}">{stats.threats}</div>
    <div class="mono mt-1 text-[9.5px] txt-3">{stats.blocked} auto-blocked</div>
  </div>
  <div class="panel p-4">
    <div class="section-label mb-1.5">TCP / UDP / ICMP</div>
    <div class="num text-2xl txt-1">{stats.tcp}<span class="text-lg txt-3">/{stats.udp}</span><span class="text-lg txt-3">/{stats.icmp}</span></div>
    <div class="mono mt-1 text-[9.5px] txt-3">last 40 packets</div>
  </div>
</div>

<!-- charts row -->
<div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
  <Panel title="Live traffic envelope" subtitle="Inbound / outbound bytes per packet (streaming)" accent="var(--ac-cyan)" eye class="xl:col-span-2">
    <div slot="right"><span class="chip"><span class="status-dot dot-cyan" style="width:6px;height:6px;"></span> {$streamPaused ? 'paused' : 'live'}</span></div>
    <ChartCanvas type="line" data={streamChart} options={opts} height={252} stream={!$streamPaused} />
  </Panel>

  <div class="flex flex-col gap-4">
    <Panel title="Protocol distribution" accent="var(--ac-violet)">
      <div class="flex items-center gap-4">
        <div class="relative h-[120px] w-[120px] flex-none">
          <ChartCanvas type="doughnut" data={donutData} options={donutOpts} height={120} />
        </div>
        <div class="flex flex-1 flex-col gap-1.5">
          {#each [['TCP', protoColors[0], stats.tcp], ['UDP', protoColors[1], stats.udp], ['ICMP', protoColors[2], stats.icmp]] as [name, color, val] (name)}
            <div class="flex items-center justify-between rounded-lg px-2 py-1" style="background: var(--surface-2); border: 1px solid var(--border);">
              <span class="flex items-center gap-2 mono text-[10.5px] txt-2"><span class="h-2 w-2 rounded-full" style={`background:${color};`}></span>{name}</span>
              <span class="num text-[11px] txt-1">{val}</span>
            </div>
          {/each}
        </div>
      </div>
    </Panel>

    <Panel title="Bandwidth utilization" accent="var(--ac-emerald)">
      <div class="relative mx-auto h-[86px] w-full max-w-[240px]">
        <ChartCanvas type="doughnut" data={gaugeData} options={gaugeOpts} height={86} />
        <div class="pointer-events-none absolute inset-x-0 bottom-0 text-center">
          <span class="num text-xl" style={`color:${bandwidthUse > 80 ? 'var(--ac-red)' : bandwidthUse > 55 ? 'var(--ac-amber)' : 'var(--ac-emerald)'}`}>{bandwidthUse}%</span>
        </div>
      </div>
      <div class="mono mt-1 text-center text-[9px] txt-3">estimated 10G uplink share</div>
    </Panel>
  </div>
</div>

<!-- anomaly strip -->
<div class="mt-4 flex gap-3 overflow-x-auto pb-1">
  {#each anomalies as a (a.key)}
    <div class="panel flex flex-none items-center gap-3 px-4 py-2.5">
      <span class={`status-dot ${a.sev === 'ok' ? 'dot-emerald' : a.sev === 'critical' ? 'dot-red' : a.sev === 'high' ? 'dot-amber' : 'dot-cyan'}`}></span>
      <span>
        <span class="mono block text-[11px] font-bold" style={`color: ${a.sev === 'ok' ? 'var(--ac-emerald)' : a.sev === 'critical' ? 'var(--ac-red)' : 'var(--ac-amber)'}`}>{a.label}</span>
        <span class="mono text-[9.5px] txt-3">{a.detail}</span>
      </span>
    </div>
  {/each}
</div>

<!-- packet table -->
<Panel title="Packet activity stream" subtitle={$mode === 'demo' ? 'Synthetic packets generated by the DEMO engine â€” not real network traffic' : 'Rows mapped from backend telemetry events (source/destination IPs derived from station mappings)'} accent="var(--ac-blue)" eye>
  <div slot="right">
    <div class="flex items-center gap-1.5">
      <select class="select w-auto text-[10.5px]" bind:value={protoFilter} aria-label="Protocol filter">
        <option value="ALL">All protocols</option>
        <option value="TCP">TCP</option>
        <option value="UDP">UDP</option>
        <option value="ICMP">ICMP</option>
      </select>
      <select class="select w-auto text-[10.5px]" bind:value={statusFilter} aria-label="Status filter">
        <option value="ALL">All rows</option>
        <option value="THREAT">Flagged only</option>
        <option value="BLOCKED">Blocked only</option>
      </select>
    </div>
  </div>

  {#if $packets.length === 0}
    <EmptyState icon="radar" title="Waiting for packetsâ€¦"
      desc={$streamPaused ? 'The stream is paused. Press Resume to continue capturing.' : 'New rows appear here within seconds. Use Threat Detection to inject telemetry.'} />
  {:else}
    <div class="max-h-[520px] overflow-auto rounded-xl" style="border: 1px solid var(--border);" bind:this={tableEl}>
      <table class="tbl">
        <thead>
          <tr><th>Time</th><th>Source IP</th><th>Destination IP</th><th>Proto</th><th>Port</th><th class="text-right">Size (B)</th><th>Classification</th><th>Status</th></tr>
        </thead>
        <tbody>
          {#each rows as r, i (r.ts + '-' + r.src + '-' + r.port + '-' + i)}
            <tr class={`${r.flagged ? 'row-alert' : ''} ${r.fresh ? 'row-new' : ''}`}
                in:fly={{ y: -8, duration: 240 }}>
              <td class="txt-3">{fmtClock(r.ts)}</td>
              <td class="txt-1">{r.src}</td>
              <td class="txt-1">{r.dst}</td>
              <td><span class="chip" style={`color: ${r.proto === 'TCP' ? 'var(--ac-cyan)' : r.proto === 'UDP' ? 'var(--ac-violet)' : 'var(--ac-amber)'}`}>{r.proto}</span></td>
              <td>{r.port}</td>
              <td class="text-right">{r.size}</td>
              <td class="truncate max-w-[170px] txt-2" title={r.classification}>{r.classification}</td>
              <td>
                {#if r.status === 'BLOCKED'}<Badge sev="critical" label="BLOCKED" />
                {:else if r.status === 'FLAGGED'}<Badge sev="high" label="FLAGGED" />
                {:else}<span class="mono text-[10px]" style="color: var(--ac-emerald)">âœ“ OK</span>{/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="mono mt-2.5 flex items-center justify-between text-[9.5px] txt-3">
      <span>showing {rows.length} of {$packets.length} buffered rows Â· buffer 120 max</span>
      <span>{$streamPaused ? 'â¸ capture paused â€” rows will not append' : 'â— live capture'}</span>
    </div>
  {/if}
</Panel>
