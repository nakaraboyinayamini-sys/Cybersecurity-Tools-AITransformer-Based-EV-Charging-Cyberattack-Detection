<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Badge from '../components/Badge.svelte';
  import Icon from '../components/Icon.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import Modal from '../components/Modal.svelte';
  import { mode, alerts, incidentLog, setAlertStatus, pushToast } from '../lib/stores.js';
  import { settings } from '../lib/settings.js';
  import { ATTACK_META, DEMO_STATIONS } from '../lib/demo.js';
  import { fmtDateTime, timeAgo, downloadFile, toCsv } from '../lib/format.js';

  let sevFilter = 'ALL';
  let statusFilter = 'ALL';
  let stationFilter = 'ALL';
  let query = '';
  let detail = null;
  let historyOpen = false;
  let sortDesc = true;

  $: stationsEnv = $mode === 'demo' ? DEMO_STATIONS.map((s) => s.id) : [...new Set($alerts.map((a) => a.station_id))].filter(Boolean);

  $: rows = $alerts
    .map((a) => ({ ...a, _status: a.status || 'NEW' }))
    .filter((a) => {
      if (sevFilter !== 'ALL' && a.severity !== sevFilter) return false;
      if (statusFilter !== 'ALL' && a._status !== statusFilter) return false;
      if (stationFilter !== 'ALL' && a.station_id !== stationFilter) return false;
      if (query && !(`${a.id} ${a.detected_attack_type} ${a.station_id} ${a.triggered_features || ''}`.toLowerCase().includes(query.toLowerCase()))) return false;
      return true;
    })
    .sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1) * (sortDesc ? 1 : -1));

  $: counts = {
    all: $alerts.length,
    CRITICAL: $alerts.filter((a) => a.severity === 'CRITICAL').length,
    HIGH: $alerts.filter((a) => a.severity === 'HIGH').length,
    MEDIUM: $alerts.filter((a) => a.severity === 'MEDIUM').length,
    LOW: $alerts.filter((a) => a.severity === 'LOW').length
  };

  $: openCount = $alerts.filter((a) => (a.status || 'NEW') !== 'RESOLVED').length;

  function act(a, status, note = '') {
    setAlertStatus(a.id, status, note);
    pushToast(status === 'RESOLVED' ? 'ok' : 'info', `Alert ${a.id} â†’ ${status}`, note || 'Workflow state updated (local session view).');
  }

  function blockIpTitle(s) {
    return s.mitigationUrl ? 'Send block request to mitigation backend' : 'Requires authorized mitigation backend (Settings â†’ Mitigation)';
  }

  async function attemptBlock(a) {
    const s = $settings;
    if (!s.mitigationUrl) {
      pushToast('medium', 'Mitigation backend not configured', 'Configure an authorized mitigation endpoint in Settings to enable IP blocking.');
      return;
    }
    pushToast('info', 'Block request queued', `Dispatching to ${s.mitigationUrl} (authorized mitigation backend).`);
    try {
      const res = await fetch(s.mitigationUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(s.mitigationKey ? { 'X-Auth-Key': s.mitigationKey } : {}) },
        body: JSON.stringify({ alert_id: a.id, station_id: a.station_id, source_ip: a.source_ip || null })
      });
      pushToast(res.ok ? 'ok' : 'high', res.ok ? 'Block request accepted' : 'Mitigation backend error', `Response ${res.status} from mitigation endpoint.`);
    } catch (e) {
      pushToast('high', 'Mitigation backend unreachable', 'The endpoint did not respond. No firewall change was made.');
    }
  }

  function exportCsv() {
    const headers = [
      { label: 'Alert ID', key: 'id' },
      { label: 'Timestamp', key: 'timestamp' },
      { label: 'Attack Type', get: (a) => ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type },
      { label: 'Severity', key: 'severity' },
      { label: 'Station', key: 'station_id' },
      { label: 'Confidence (%)', key: 'confidence_score' },
      { label: 'Status', get: (a) => a._status },
      { label: 'Triggered Features', key: 'triggered_features' }
    ];
    downloadFile('evshield_alerts.csv', toCsv(rows, headers));
  }
</script>

<PageHeader subtitle="Triage, investigate and resolve detected intrusions">
  <button class="btn btn-ghost btn-xs" on:click={exportCsv}><Icon name="download" size={12} /> Export CSV</button>
  <button class="btn btn-soft btn-xs" on:click={() => (historyOpen = true)}><Icon name="clock" size={12} /> Incident history</button>
</PageHeader>

{#if $mode === 'live'}
  <div class="surface panel mb-4 flex flex-wrap items-center gap-2 px-4 py-2.5">
    <Icon name="info" size={13} />
    <span class="mono text-[10.5px] txt-2">Alert workflow actions (investigate / resolve) update the local session view. Persistence via an alert-update backend endpoint is scoped for a future release.</span>
  </div>
{/if}

<!-- severity tabs -->
<div class="flex flex-wrap items-center gap-2">
  {#each [['ALL', 'All', 'var(--ac-cyan)'], ['CRITICAL', 'Critical', 'var(--ac-red)'], ['HIGH', 'High', 'var(--ac-orange)'], ['MEDIUM', 'Medium', 'var(--ac-amber)'], ['LOW', 'Low', 'var(--ac-slate)']] as [key, label, color] (key)}
    <button class="flex items-center gap-2 rounded-xl border px-3.5 py-2 transition-all"
            style={`background: ${sevFilter === key ? `color-mix(in srgb, ${color} 14%, transparent)` : 'var(--surface)'}; border-color: ${sevFilter === key ? `color-mix(in srgb, ${color} 45%, transparent)` : 'var(--border)'};`}
            on:click={() => (sevFilter = key)}>
      <span class={`status-dot ${key === 'CRITICAL' ? 'dot-red' : key === 'HIGH' ? 'dot-amber' : key === 'MEDIUM' ? 'dot-amber' : key === 'LOW' ? 'dot-slate' : 'dot-cyan'}`} style="width:7px;height:7px;"></span>
      <span class="mono text-[11px] font-bold txt-1">{label}</span>
      <span class="num rounded-md px-1.5 py-0.5 text-[10px]" style={`background: color-mix(in srgb, ${color} 14%, transparent); color: ${color};`}>{counts[key]}</span>
    </button>
  {/each}
  <span class="ml-auto chip"><Icon name="inbox" size={11} /> {openCount} unresolved</span>
</div>

<!-- filters -->
<div class="panel mt-3 grid grid-cols-1 gap-2.5 p-3 md:grid-cols-3">
  <input class="input" placeholder="Search ID, type, featuresâ€¦" bind:value={query} />
  <select class="select" bind:value={stationFilter}>
    <option value="ALL">All stations</option>
    {#each stationsEnv as st (st)}<option value={st}>{st}</option>{/each}
  </select>
  <select class="select" bind:value={statusFilter}>
    <option value="ALL">All statuses</option>
    <option value="NEW">New</option>
    <option value="INVESTIGATING">Investigating</option>
    <option value="RESOLVED">Resolved</option>
  </select>
</div>

<!-- table -->
<div class="panel mt-4 overflow-hidden">
  {#if rows.length === 0}
    <EmptyState icon="shield-check" title="No alerts match these filters"
      desc={counts.all === 0 ? 'No intrusion alerts recorded yet â€” the network is quiet.' : 'Adjust the severity/status filters or search text.'} />
  {:else}
    <div class="max-h-[600px] overflow-auto">
      <table class="tbl">
        <thead>
          <tr><th>ID</th><th>Attack category</th><th>Severity</th><th>Station</th><th>Detected</th><th>Confidence</th><th>Status</th><th class="text-right">Actions</th></tr>
        </thead>
        <tbody>
          {#each rows as a (a.id)}
            <tr class:a-row-alert-thin={a.severity === 'CRITICAL' && a._status === 'NEW'}>
              <td class="font-bold" style="color: var(--ac-cyan)">{a.id}</td>
              <td>
                <span class="mono text-[11px] font-bold" style={`color: ${ATTACK_META[a.detected_attack_type]?.hex || 'var(--text-1)'}`}>
                  {ATTACK_META[a.detected_attack_type]?.label || a.detected_attack_type}
                </span>
              </td>
              <td><Badge sev={a.severity?.toLowerCase()} label={a.severity} pulse={a.severity === 'CRITICAL' && a._status === 'NEW'} /></td>
              <td class="txt-1">{a.station_id}</td>
              <td class="txt-3">{timeAgo(a.timestamp)}</td>
              <td class="num" style="color: var(--ac-emerald)">{Number(a.confidence_score ?? a.confidence ?? 0).toFixed(1)}%</td>
              <td>
                <span class="badge {a._status === 'RESOLVED' ? 'sev-ok' : a._status === 'INVESTIGATING' ? 'sev-info' : 'sev-medium'}">{a._status}</span>
              </td>
              <td class="text-right">
                <div class="flex items-center justify-end gap-1">
                  <button class="btn btn-icon btn-soft" title="View alert details" on:click={() => (detail = a)}><Icon name="eye" size={13} /></button>
                  <button class="btn btn-icon btn-soft" title="Mark investigated" on:click={() => act(a, 'INVESTIGATING', 'Analyst review started.')} disabled={a._status === 'RESOLVED'}><Icon name="check-check" size={13} /></button>
                  <button class="btn btn-icon btn-soft" title="Resolve" on:click={() => act(a, 'RESOLVED', 'Incident closed after mitigation.')} disabled={a._status === 'RESOLVED'}><Icon name="circle-check" size={13} /></button>
                  <span class="tooltip-host">
                    <button class="btn btn-icon btn-soft" title={blockIpTitle($settings) } on:click={() => attemptBlock(a)} disabled={!$settings.mitigationUrl} style={!$settings.mitigationUrl ? 'opacity: 0.5;' : ''}>
                      <Icon name="ban" size={13} />
                    </button>
                    <span class="tip">{$settings.mitigationUrl ? 'Send block request to mitigation backend' : 'Requires authorized mitigation backend (Settings â†’ Mitigation)'}</span>
                  </span>
                </div>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <div class="mono flex items-center justify-between border-t px-4 py-2 text-[9.5px] txt-3" style="border-color: var(--border);">
      <span>{rows.length} alerts shown Â· {$mode === 'demo' ? 'synthetic dataset' : 'live backend alert feed'}</span>
      <span>source IP attribution is generated statements only in demo mode</span>
    </div>
  {/if}
</div>

<!-- detail modal -->
{#if detail}
  <Modal title="Alert {detail.id} â€” {ATTACK_META[detail.detected_attack_type]?.label || detail.detected_attack_type}" width="max-w-3xl" onClose={() => (detail = null)}>
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div class="flex flex-col gap-3">
        <div class="rounded-xl p-4" style={`background: color-mix(in srgb, ${ATTACK_META[detail.detected_attack_type]?.hex || '#94a3b8'} 9%, transparent); border: 1px solid color-mix(in srgb, ${ATTACK_META[detail.detected_attack_type]?.hex || '#94a3b8'} 36%, transparent);`}>
          <div class="flex items-center justify-between">
            <span class="font-display text-lg font-bold" style={`color: ${ATTACK_META[detail.detected_attack_type]?.hex || 'var(--text-1)'}`}>{ATTACK_META[detail.detected_attack_type]?.label || detail.detected_attack_type}</span>
            <Badge sev={detail.severity?.toLowerCase()} label={detail.severity} />
          </div>
          <p class="mono mt-2 text-[10.5px] leading-relaxed txt-2">{detail.triggered_features}</p>
        </div>
        <div class="mono grid grid-cols-2 gap-2 text-[10px]">
          {#each [['Alert ID', detail.id], ['Affected station', detail.station_id], ['Detection time', fmtDateTime(detail.timestamp)], ['Confidence', `${Number(detail.confidence_score ?? detail.confidence ?? 0).toFixed(1)}%`], ['Status', detail._status || detail.status || 'NEW'], ['Recommended', detail.recommended_response]] as [k, v] (k)}
            <div class="col-span-2 rounded-lg px-3 py-2" style="background: var(--surface-dim); border: 1px solid var(--border);">
              <span class="txt-3 uppercase tracking-wider text-[9px]">{k}</span>
              <div class="mt-0.5 txt-1 {k === 'Alert ID' || k === 'Recommended' ? 'font-bold' : ''}">{v}</div>
            </div>
          {/each}
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <div class="section-label">Response actions</div>
        <button class="btn btn-soft w-full justify-start" on:click={() => act(detail, 'INVESTIGATING', 'Analyst review started.')} disabled={detail._status === 'RESOLVED'}>
          <Icon name="check-check" size={13} /> Mark as investigated
        </button>
        <button class="btn btn-soft w-full justify-start" on:click={() => act(detail, 'RESOLVED', 'Incident closed after mitigation.')} disabled={detail._status === 'RESOLVED'}>
          <Icon name="circle-check" size={13} /> Resolve alert
        </button>
        <span class="tooltip-host">
          <button class="btn btn-soft w-full justify-start" on:click={() => attemptBlock(detail)} disabled={!$settings.mitigationUrl}>
            <Icon name="ban" size={13} /> Block suspicious IP {#if !$settings.mitigationUrl}<span class="mono text-[9px] txt-3">(no backend)</span>{/if}
          </button>
          <span class="tip">block IP only when connected to an authorized mitigation backend</span>
        </span>
        <div class="mt-1 rounded-xl p-3" style="background: var(--surface-dim); border: 1px solid var(--border);">
          <div class="section-label mb-1.5">Incident history</div>
          <div class="relative pl-6" style="min-height: 40px;">
            <div class="timeline-line"></div>
            {#each $incidentLog.filter((l) => l.id === detail.id) as ih (ih.ts)}
              <div class="relative mb-2.5">
                <span class="absolute -left-[18.2px] top-1 z-10 h-2.5 w-2.5 rounded-full" style="background: var(--ac-cyan); box-shadow: 0 0 8px var(--ac-cyan);"></span>
                <span class="mono text-[10px] txt-1">{ih.status}</span>
                <span class="mono ml-2 text-[9px] txt-3">{fmtDateTime(ih.ts)}</span>
                {#if ih.note}<span class="mono block text-[9.5px] txt-3">{ih.note}</span>{/if}
              </div>
            {:else}
              <span class="mono text-[10px] txt-3">No local workflow events yet for this alert.</span>
            {/each}
          </div>
        </div>
      </div>
    </div>
  </Modal>
{/if}

<!-- incident history modal -->
{#if historyOpen}
  <Modal title="Incident history â€” local workflow audit trail" onClose={() => (historyOpen = false)}>
    {#if $incidentLog.length === 0}
      <EmptyState icon="clock" title="No workflow activity yet" desc="When you mark alerts as investigated or resolved, those transitions are logged here." />
    {:else}
      <div class="relative pl-7">
        <div class="timeline-line"></div>
        {#each $incidentLog as h (h.ts + h.id)}
          <div class="relative mb-3.5">
            <span class="absolute -left-[22.4px] top-1 z-10 h-2.5 w-2.5 rounded-full" style="background: {h.status === 'RESOLVED' ? 'var(--ac-emerald)' : 'var(--ac-cyan)'};"></span>
            <span class="mono text-[11px] font-bold txt-1">{h.id} â†’ {h.status}</span>
            <span class="mono ml-2 text-[9.5px] txt-3">{fmtDateTime(h.ts)}</span>
            {#if h.note}<span class="mono block text-[10px] txt-3">{h.note}</span>{/if}
          </div>
        {/each}
      </div>
    {/if}
  </Modal>
{/if}

<style>
  tr.a-row-alert-thin td:first-child {
    box-shadow: inset 3px 0 0 var(--ac-red);
  }
</style>
