<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Badge from '../components/Badge.svelte';
  import Icon from '../components/Icon.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { mode, overview, alerts, modelInfo, packets, pushToast } from '../lib/stores.js';
  import { extractKpis } from '../lib/live.js';
  import { ATTACK_META } from '../lib/demo.js';
  import { fmtDateTime, fmtNum, downloadFile, toCsv } from '../lib/format.js';
  import { slide } from 'svelte/transition';

  const RANGES = [
    { id: '1H',  label: 'Last hour',     ms: 3600e3 },
    { id: '24H', label: 'Last 24 hours', ms: 86400e3 },
    { id: '7D',  label: 'Last 7 days',   ms: 7 * 86400e3 },
    { id: 'ALL', label: 'Entire feed',   ms: Infinity }
  ];
  let rangeId = '24H';
  $: range = RANGES.find((r) => r.id === rangeId) || RANGES[1];

  let reportTitle = 'EV Shield AI â€” Security Situation Report';
  let sections = { kpi: true, mix: true, stations: true, alerts: true, model: true };
  let report = null;
  let reportLog = [];

  function tsOf(a) {
    const d = new Date(String(a.timestamp).replace(' ', 'T'));
    return isNaN(d) ? null : d.getTime();
  }

  function buildReport() {
    const now = new Date();
    const rangeLabel = range.ms === Infinity ? 'Entire available feed' : `Last ${range.label.replace('Last ', '')}`;
    const alertsInRange = ($alerts || [])
      .map((a) => ({ ...a, tsMs: tsOf(a) }))
      .filter((a) => a.tsMs !== null && (range.ms === Infinity || Date.now() - a.tsMs <= range.ms));

    /* KPI snapshot */
    const kpiDefs = $overview
      ? extractKpis($overview, $mode, null)
      : [];

    /* attack mix */
    const mix = {};
    for (const a of alertsInRange) mix[a.detected_attack_type] = (mix[a.detected_attack_type] || 0) + 1;
    const mixRows = Object.entries(mix).sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count, pct: alertsInRange.length ? Math.round((count / alertsInRange.length) * 100) : 0 }));

    /* stations */
    const stationRows = ($overview?.stations || []).map((s) => ({
      id: s.id, name: s.name || s.location || '', status: s.status || 'NORMAL',
      power: Number(s.current_power || 0), sessions: s.active_sessions ?? 'â€”'
    }));

    /* alert log (top 20 newest) */
    const alertRows = [...alertsInRange].sort((a, b) => b.tsMs - a.tsMs).slice(0, 20);

    /* model metrics â€” from the backend only, never invented here */
    const om = $modelInfo?.overall_metrics || null;
    const modelRow = om ? {
      accuracy: om.accuracy ?? null,
      precision: om.precision ?? null,
      recall: om.recall ?? null,
      f1: om.f1_score ?? om.f1 ?? null,
      evalMode: $modelInfo?.evaluation_mode || ''
    } : null;

    return {
      id: 'RPT-' + String(now.getTime()).slice(-6),
      title: reportTitle.trim() || 'EV Shield AI Report',
      createdAt: now.getTime(),
      rangeLabel,
      modeLabel: $mode === 'demo' ? 'DEMO / SIMULATION' : 'LIVE â€” BACKEND',
      isDemo: $mode === 'demo',
      packetCount: $packets.length,
      kpis: kpiDefs.map((k) => ({ label: k.label, display: k.unavailable ? 'N/A' : fmtNum(k.value), unavailable: k.unavailable })),
      mix: mixRows,
      incidentTotal: alertsInRange.length,
      stations: stationRows,
      alertRows,
      model: modelRow,
      sectionsEnabled: { ...sections }
    };
  }

  function generate() {
    report = buildReport();
    reportLog = [{ id: report.id, title: report.title, ts: report.createdAt, range: report.rangeLabel, mode: report.modeLabel }, ...reportLog].slice(0, 8);
    pushToast('ok', 'Report generated', `${report.id} Â· ${report.incidentTotal} incidents in scope.`);
  }

  function openReport(entry) {
    if (report?.id === entry.id) return;
    report = buildReport(); // freshly rebuild with current data; entry kept for trace
    report.id = entry.id;
    report.title = entry.title;
    report.createdAt = entry.ts;
    report.rangeLabel = entry.range;
    pushToast('info', 'Report re-opened', `${entry.id} (rebuilt from current session data).`);
  }

  function exportCsv() {
    if (!report) return;
    const parts = [];
    if (report.kpis?.length) {
      parts.push('SECTION,METRIC,VALUE');
      for (const k of report.kpis) parts.push(`KPI,${k.label},${k.display}`);
      parts.push('');
    }
    if (report.mix?.length) {
      parts.push('ATTACK TYPE,INCIDENTS,SHARE (%)');
      for (const m of report.mix) parts.push(`${m.type},${m.count},${m.pct}`);
      parts.push('');
    }
    if (report.stations?.length) {
      parts.push('STATION,NAME,OPERATIONAL STATUS,POWER (kW),SESSIONS');
      for (const s of report.stations) parts.push(`${s.id},${s.name},${s.status},${s.power},${s.sessions}`);
      parts.push('');
    }
    if (report.alertRows?.length) {
      const csv = toCsv(report.alertRows, [
        { label: 'Alert ID', key: 'id' },
        { label: 'Timestamp', key: 'timestamp' },
        { label: 'Attack Type', get: (a) => ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type },
        { label: 'Severity', key: 'severity' },
        { label: 'Station', key: 'station_id' },
        { label: 'Confidence (%)', key: 'confidence_score' },
        { label: 'Status', key: 'status' }
      ]);
      parts.push(csv);
    }
    downloadFile(`${report.id}_evshield_report.csv`, parts.join('\n'));
  }

  /* PDF export via browser print on a clean printable window */
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function printReport() {
    if (!report) return;
    const w = window.open('', '_blank', 'width=940,height=1100');
    if (!w) {
      pushToast('medium', 'Popup blocked', 'Allow popups for this page to use the browser-print PDF export.');
      return;
    }
    const stamp = new Date(report.createdAt).toLocaleString();
    const demoNote = report.isDemo
      ? '<p class="note warn">DEMO / SIMULATION MODE â€” all values in this document are synthetic and were not observed from live infrastructure.</p>'
      : '<p class="note ok">LIVE MODE â€” values aggregated from the FastAPI telemetry backend.</p>';

    const kpiHtml = report.kpis?.length ? `
      <h2>1 Â· Key indicators <span class="dim">(as of generation time)</span></h2>
      <table class="kpi"><tbody>${report.kpis.map((k) => `<tr><td>${esc(k.label)}</td><td class="v">${esc(k.display)}</td></tr>`).join('')}</tbody></table>` : '';

    const mixHtml = report.mix?.length ? `
      <h2>2 Â· Attack category distribution â€” ${report.incidentTotal} incidents in scope</h2>
      <table><thead><tr><th>Attack class</th><th>Incidents</th><th>Share</th></tr></thead>
      <tbody>${report.mix.map((m) => `<tr><td>${esc(ATTACK_META[m.type]?.label || m.type)}</td><td>${m.count}</td><td>${m.pct}%</td></tr>`).join('')}</tbody></table>` : '';

    const stHtml = report.stations?.length ? `
      <h2>3 Â· Charging station status</h2>
      <table><thead><tr><th>Station</th><th>Name</th><th>Status</th><th>Power (kW)</th><th>Sessions</th></tr></thead>
      <tbody>${report.stations.map((s) => `<tr><td>${esc(s.id)}</td><td>${esc(s.name)}</td><td>${esc(s.status)}</td><td>${s.power.toFixed(1)}</td><td>${esc(String(s.sessions))}</td></tr>`).join('')}</tbody></table>` : '';

    const alHtml = report.alertRows?.length ? `
      <h2>4 Â· Intrusion alert log (newest 20)</h2>
      <table><thead><tr><th>ID</th><th>Time</th><th>Type</th><th>Severity</th><th>Station</th><th>Conf.</th><th>Status</th></tr></thead>
      <tbody>${report.alertRows.map((a) => `<tr><td>${esc(a.id)}</td><td>${esc(String(a.timestamp))}</td><td>${esc(ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type)}</td><td>${esc(a.severity)}</td><td>${esc(a.station_id)}</td><td>${esc(String(Number(a.confidence_score ?? 0).toFixed(1) + '%'))}</td><td>${esc(a.status)}</td></tr>`).join('')}</tbody></table>` : '';

    const modelHtml = report.model ? `
      <h2>5 Â· Transformer model evaluation</h2>
      <table class="kpi"><tbody>
        <tr><td>Accuracy</td><td class="v">${report.model.accuracy ?? 'â€”'}</td></tr>
        <tr><td>Precision</td><td class="v">${report.model.precision ?? 'â€”'}</td></tr>
        <tr><td>Recall</td><td class="v">${report.model.recall ?? 'â€”'}</td></tr>
        <tr><td>F1-score</td><td class="v">${report.model.f1 ?? 'â€”'}</td></tr>
      </tbody></table>
      <p class="dim">${esc(report.model.evalMode)} â€” evaluation figures come from the backend model registry; detection confidence shown per alert is prediction strength, not accuracy.</p>` : '';

    const wdoc = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>
      * { box-sizing: border-box; }
      body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; margin: 34px 42px; }
      h1 { font-size: 21px; margin: 0 0 2px; color: #0f172a; }
      .brand { font-size: 11px; letter-spacing: 0.2em; color: #0f62fe; font-weight: 700; margin-bottom: 6px; }
      .meta { font-size: 11.5px; color: #64748b; margin-bottom: 14px; }
      h2 { font-size: 13.5px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #e2e8f0; color: #0f172a; }
      h2 .dim { font-size: 10px; color: #94a3b8; }
      table { border-collapse: collapse; width: 100%; font-size: 11px; }
      th { background: #f1f5f9; text-align: left; padding: 6px 9px; border: 1px solid #e2e8f0; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; }
      td { padding: 5.5px 9px; border: 1px solid #e2e8f0; }
      .kpi td { width: 50%; }
      .kpi td.v { font-weight: 700; text-align: right; color: #0e7490; }
      .note { font-size: 10.5px; padding: 8px 11px; border-radius: 6px; margin: 10px 0; }
      .note.warn { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
      .note.ok { background: #d1fae5; color: #065f46; border: 1px solid #6ee7b7; }
      .foot { margin-top: 26px; padding-top: 10px; border-top: 1px solid #e2e8f0; font-size: 9.5px; color: #94a3b8; }
      @media print { body { margin: 12mm; } }
    </style></head><body>
      <div class="brand">EV SHIELD AI Â· SOC REPORTING</div>
      <h1>${esc(report.title)}</h1>
      <div class="meta">Report ID ${esc(report.id)} Â· generated ${esc(stamp)} Â· scope: ${esc(report.rangeLabel)} Â· buffered packets in session: ${report.packetCount}</div>
      ${demoNote}
      ${report.sectionsEnabled.kpi ? kpiHtml : ''}
      ${report.sectionsEnabled.mix ? mixHtml : ''}
      ${report.sectionsEnabled.stations ? stHtml : ''}
      ${report.sectionsEnabled.alerts ? alHtml : ''}
      ${report.sectionsEnabled.model ? modelHtml : ''}
      <div class="foot">Generated by EV Shield AI â€” academic prototype for Transformer-based EV charging cyberattack detection. This document ${
        report.isDemo ? 'contains simulated data.' : 'reflects backend telemetry at generation time.'
      }</div>
      <script>
        window.onload = function () { setTimeout(function () { window.print(); }, 350); };
      <\/script>
    </body></html>`;
    w.document.open();
    w.document.write(wdoc);
    w.document.close();
  }

  function quickPacketsCsv() {
    downloadFile('evshield_packet_activity.csv', toCsv($packets, [
      { label: 'Timestamp', get: (r) => new Date(r.ts).toISOString() },
      { label: 'Source IP', key: 'src' },
      { label: 'Destination IP', key: 'dst' },
      { label: 'Protocol', key: 'proto' },
      { label: 'Port', key: 'port' },
      { label: 'Size (B)', key: 'size' },
      { label: 'Classification', key: 'classification' },
      { label: 'Status', key: 'status' }
    ]));
  }

  function quickAlertsCsv() {
    downloadFile('evshield_alerts.csv', toCsv($alerts, [
      { label: 'Alert ID', key: 'id' },
      { label: 'Timestamp', key: 'timestamp' },
      { label: 'Attack Type', get: (a) => ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type },
      { label: 'Severity', key: 'severity' },
      { label: 'Station', key: 'station_id' },
      { label: 'Confidence (%)', key: 'confidence_score' },
      { label: 'Status', key: 'status' }
    ]));
  }
</script>

<PageHeader subtitle="Assemble, preview and export security operations reports">
  <button class="btn btn-soft btn-xs" on:click={quickPacketsCsv}><Icon name="download" size={12} /> Packets CSV</button>
  <button class="btn btn-soft btn-xs" on:click={quickAlertsCsv}><Icon name="download" size={12} /> Alerts CSV</button>
</PageHeader>

<div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
  <!-- builder -->
  <Panel title="Report builder" subtitle="Scope, sections and naming" accent="var(--ac-cyan)">
    <div class="flex flex-col gap-3.5">
      <div>
        <div class="section-label mb-1.5">Report title</div>
        <input class="input" bind:value={reportTitle} maxlength={90} />
      </div>
      <div>
        <div class="section-label mb-1.5">Data scope</div>
        <select class="select" bind:value={rangeId}>
          {#each RANGES as r (r.id)}<option value={r.id}>{r.label}</option>{/each}
        </select>
      </div>
      <div>
        <div class="section-label mb-1.5">Sections</div>
        <div class="flex flex-col gap-1.5">
          {#each [['kpi', 'Key indicators (KPI snapshot)'], ['mix', 'Attack category distribution'], ['stations', 'Charging station status'], ['alerts', 'Intrusion alert log (top 20)'], ['model', 'Transformer model evaluation']] as [key, label] (key)}
            <label class="flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-colors hover-soft"
                   style="background: var(--surface-2); border: 1px solid var(--border);">
              <input type="checkbox" checked={sections[key]} on:change={(e) => (sections[key] = e.target.checked)}
                     style="accent-color: var(--ac-cyan); width: 14px; height: 14px;" />
              <span class="mono text-[10.5px] txt-2">{label}</span>
            </label>
          {/each}
        </div>
      </div>
      <button class="btn btn-primary w-full" on:click={generate}>
        <Icon name="file-text" size={14} /> Generate report
      </button>
      {#if report}
        <div class="grid grid-cols-2 gap-2">
          <button class="btn btn-ghost" on:click={exportCsv}><Icon name="download" size={12} /> CSV</button>
          <button class="btn btn-ghost" on:click={printReport}><Icon name="printer" size={12} /> PDF / Print</button>
        </div>
      {/if}
      <p class="mono rounded-lg px-3 py-2 text-[9.5px] leading-relaxed" style="background: color-mix(in srgb, var(--ac-cyan) 7%, transparent); border: 1px solid color-mix(in srgb, var(--ac-cyan) 26%, transparent); color: var(--text-2);">
        Reports are assembled in-memory from the current session's stores. CSV saves locally; PDF opens a browser print dialog â€” choose "Save as PDF".
      </p>
    </div>
  </Panel>

  <!-- preview -->
  <div class="xl:col-span-2">
    <Panel title="Report preview" subtitle={report ? `${report.id} Â· generated ${fmtDateTime(report.createdAt)}` : 'Generate a report to preview'} accent="var(--ac-violet)" eye>
      {#if !report}
        <EmptyState icon="file-text" title="No report generated yet"
          desc="Configure the builder on the left, then Generate. The preview mirrors exactly what CSV / PDF exports contain." />
      {:else}
        <div class="report-body">
          <div class="mb-4 flex flex-wrap items-center gap-2 rounded-xl p-3.5" style="background: var(--surface-dim); border: 1px solid var(--border);">
            <Icon name="clipboard-list" size={16} />
            <span class="font-display text-[15px] font-bold txt-1">{report.title}</span>
            <Badge sev={report.isDemo ? 'medium' : 'ok'} label={report.modeLabel} />
            <span class="chip">{report.rangeLabel}</span>
            <span class="chip">{report.incidentTotal} incidents</span>
          </div>

          {#if report.kpis?.length}
            <div class="section-label mb-2">1 Â· Key indicators</div>
            <div class="mb-5 grid grid-cols-2 gap-2 md:grid-cols-3">
              {#each report.kpis as k (k.label)}
                <div class="rounded-lg px-3 py-2" style="background: var(--surface-2); border: 1px solid {k.unavailable ? 'color-mix(in srgb, var(--ac-amber) 34%, var(--border))' : 'var(--border)'};">
                  <div class="section-label truncate">{k.label}</div>
                  <div class="num mt-0.5 text-[16px] {k.unavailable ? '' : 'txt-1'}" style={k.unavailable ? 'color: var(--ac-amber)' : ''}>{k.display}</div>
                </div>
              {/each}
            </div>
          {/if}

          {#if report.mix?.length}
            <div class="section-label mb-2">2 Â· Attack distribution Â· {report.incidentTotal} incidents</div>
            <div class="mb-5 flex flex-col gap-1.5">
              {#each report.mix as m (m.type)}
                <div class="flex items-center gap-2.5">
                  <span class="mono w-[150px] flex-none truncate text-[10.5px]" style={`color: ${ATTACK_META[m.type]?.hex || 'var(--text-2)'}`}>{ATTACK_META[m.type]?.label || m.type}</span>
                  <div class="progress-track flex-1">
                    <div class="progress-fill" style={`width:${m.pct}%; --pf: ${ATTACK_META[m.type]?.hex || 'var(--ac-slate)'};`}></div>
                  </div>
                  <span class="num w-16 flex-none text-right text-[11px] txt-1">{m.count} Â· {m.pct}%</span>
                </div>
              {/each}
            </div>
          {:else}
            <p class="mb-5 text-[11px] txt-3">No incidents recorded in the selected scope.</p>
          {/if}

          {#if report.stations?.length}
            <div class="section-label mb-2">3 Â· Station status</div>
            <div class="mb-5 grid grid-cols-1 gap-1.5 md:grid-cols-2">
              {#each report.stations as s (s.id)}
                <div class="flex items-center gap-2.5 rounded-lg px-3 py-1.5" style="background: var(--surface-2); border: 1px solid var(--border);">
                  <span class={`status-dot ${s.status === 'UNDER_ATTACK' ? 'dot-red' : s.status === 'SUSPICIOUS' ? 'dot-amber' : 'dot-emerald'}`}></span>
                  <span class="mono text-[10.5px] font-bold txt-1">{s.id}</span>
                  <span class="mono flex-1 truncate text-[9.5px] txt-3">{s.name}</span>
                  <span class="mono text-[10px]" style="color: var(--ac-cyan)">{s.power.toFixed(1)} kW</span>
                </div>
              {/each}
            </div>
          {/if}

          {#if report.alertRows?.length}
            <div class="section-label mb-2">4 Â· Intrusion alert log (newest 20)</div>
            <div class="mb-5 overflow-x-auto rounded-xl" style="border: 1px solid var(--border);">
              <table class="tbl">
                <thead><tr><th>ID</th><th>Time</th><th>Type</th><th>Severity</th><th>Station</th><th>Conf.</th><th>Status</th></tr></thead>
                <tbody>
                  {#each report.alertRows as a (a.id + a.tsMs)}
                    <tr>
                      <td class="font-bold" style="color: var(--ac-cyan)">{a.id}</td>
                      <td class="txt-3">{String(a.timestamp)}</td>
                      <td style={`color: ${ATTACK_META[a.detected_attack_type]?.hex || 'var(--text-2)'}`}>{ATTACK_META[a.detected_attack_type]?.short || a.detected_attack_type}</td>
                      <td><Badge sev={a.severity?.toLowerCase()} label={a.severity} /></td>
                      <td class="txt-1">{a.station_id}</td>
                      <td class="num">{Number(a.confidence_score ?? 0).toFixed(1)}%</td>
                      <td class="txt-3">{a.status}</td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          {/if}

          {#if report.model}
            <div class="section-label mb-2">5 Â· Transformer model evaluation</div>
            <div class="mono grid grid-cols-2 gap-2 md:grid-cols-4">
              {#each [['Accuracy', report.model.accuracy], ['Precision', report.model.precision], ['Recall', report.model.recall], ['F1-score', report.model.f1]] as [k, v] (k)}
                <div class="rounded-lg px-3 py-2.5" style="background: var(--surface-2); border: 1px solid var(--border);">
                  <div class="section-label">{k}</div>
                  <div class="num mt-0.5 text-[16px]" style="color: var(--ac-cyan)">{v == null ? 'â€”' : v + '%'}</div>
                </div>
              {/each}
            </div>
            <p class="mono mt-2 text-[9.5px] txt-3">{report.model.evalMode} Â· confidence per alert is prediction strength, not model accuracy.</p>
          {/if}
        </div>
      {/if}
    </Panel>
  </div>
</div>

<!-- history -->
<div class="mt-4">
  <Panel title="Generated this session" subtitle="In-memory build log â€” cleared on reload" accent="var(--ac-emerald)">
    {#if reportLog.length === 0}
      <EmptyState icon="inbox" title="No reports yet" desc="Every generated report is listed here for the current browser session." />
    {:else}
      <div class="flex flex-col gap-1.5" transition:slide={{ duration: 200 }}>
        {#each reportLog as h (h.id)}
          <button class="flex cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors hover-soft"
                  style="background: var(--surface-2); border: 1px solid var(--border);"
                  on:click={() => openReport(h)}>
            <Icon name="file-text" size={14} />
            <span class="mono text-[11px] font-bold" style="color: var(--ac-cyan)">{h.id}</span>
            <span class="flex-1 truncate text-[11px] txt-2">{h.title}</span>
            <Badge sev={h.mode === 'DEMO / SIMULATION' ? 'medium' : 'ok'} label={h.mode} />
            <span class="chip">{h.range}</span>
            <span class="mono flex-none text-[9.5px] txt-3">{fmtDateTime(h.ts)}</span>
          </button>
        {/each}
      </div>
    {/if}
  </Panel>
</div>
