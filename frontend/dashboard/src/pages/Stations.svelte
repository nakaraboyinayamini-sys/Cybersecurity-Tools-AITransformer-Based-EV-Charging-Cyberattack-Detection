<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Icon from '../components/Icon.svelte';
  import Badge from '../components/Badge.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import { mode, overview, pushToast } from '../lib/stores.js';
  import { injectAttack } from '../lib/live.js';
  import { DEMO_STATIONS, ATTACK_META } from '../lib/demo.js';
  import { api } from '../lib/api.js';
  import { fmtTime, timeAgo } from '../lib/format.js';
  import { fly, fade } from 'svelte/transition';

  /* Station list comes from the overview payload in live mode, DEMO config otherwise */
  $: stations = $mode === 'demo'
    ? ($overview?.stations || DEMO_STATIONS.map((s) => ({ ...s, status: 'NORMAL' })))
    : ($overview?.stations || []);

  let selected = null;
  let detailData = null;

  async function openStation(st) {
    selected = st;
    detailData = null;
    if ($mode === 'live') {
      const res = await api.station(st.id);
      if (res.ok && res.data?.status === 'success') detailData = res.data.data;
    } else {
      // demo detail synthesis
      await new Promise((r) => setTimeout(r, 260));
      const alerts = ($overview?.stations || []).find((x) => x.id === st.id) && st.status !== 'NORMAL'
        ? [{
            id: 'AL-' + Math.random().toString(10).slice(2, 6),
            station_id: st.id,
            detected_attack_type: st.last_attack_type || 'DoS ATTACK',
            confidence_score: 92 + Math.round(Math.random() * 7),
            severity: st.status === 'UNDER_ATTACK' ? 'CRITICAL' : 'HIGH',
            triggered_features: 'Traffic intensity 6.4 Â· integrity 0.62 Â· RPS 210 req/s',
            recommended_response: 'Isolate segment & rotate credentials.',
            timestamp: new Date().toISOString().slice(0, 19)
          }] : [];
      detailData = {
        station: { ...st },
        alerts,
        recent_logs: alerts.map((a) => ({ id: 1, timestamp: a.timestamp, event_type: `TELEMETRY_EVALUATION_${a.detected_attack_type.replace(' ', '_')}`, prediction: a.detected_attack_type, confidence: a.confidence_score, severity: a.severity, status: 'FLAGGED', details: a.triggered_features }))
      };
    }
  }

  $: statusSummary = ({
    normal: stations.filter((s) => s.status === 'NORMAL').length,
    suspicious: stations.filter((s) => s.status === 'SUSPICIOUS').length,
    attack: stations.filter((s) => s.status === 'UNDER_ATTACK').length,
    total: stations.length
  });

  const loadPct = (st) => st.max_power ? Math.min(100, Math.round(((st.current_power || 0) / st.max_power) * 100)) : 0;
</script>

<PageHeader subtitle="Physical terminals, network health and per-station security posture">
  {#if $mode === 'demo'}<span class="badge sev-medium">Simulated infrastructure</span>
  {:else}<span class="badge sev-ok">Backend station registry</span>{/if}
</PageHeader>

<div class="grid grid-cols-2 gap-3 md:grid-cols-4 stagger">
  {#each [['Total stations', statusSummary.total, 'var(--ac-cyan)', 'server'],
          ['Secure', statusSummary.normal, 'var(--ac-emerald)', 'shield-check'],
          ['Suspicious', statusSummary.suspicious, 'var(--ac-amber)', 'triangle-alert'],
          ['Compromised', statusSummary.attack, 'var(--ac-red)', 'octagon-alert']] as [label, value, color, icon] (label)}
    <div class="panel flex items-center gap-3 p-4">
      <span class="kpi-icon" style={`--ac:${color}; color:${color}; background: color-mix(in srgb, ${color} 12%, transparent); border-color: color-mix(in srgb, ${color} 26%, transparent);`}>
        <Icon name={icon} size={18} />
      </span>
      <div>
        <div class="num text-2xl" style={`color: ${color}`}>{value}</div>
        <div class="section-label mt-0.5">{label}</div>
      </div>
    </div>
  {/each}
</div>

<div class="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
  <!-- topology -->
  <Panel title="Network topology" subtitle="Abstract grid â€” CSMS core & charging terminals" accent="var(--ac-violet)">
    <div class="relative aspect-[4/3] w-full select-none">
      <svg class="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {#each stations as st (st.id)}
          <line x1="50" y1="50" x2={st.x} y2={st.y} class="topology-line"
                stroke={st.status === 'UNDER_ATTACK' ? 'rgba(251,90,109,0.5)' : st.status === 'SUSPICIOUS' ? 'rgba(251,191,36,0.45)' : 'rgba(34,211,238,0.4)'}
                stroke-width="0.4" />
        {/each}
      </svg>
      <!-- CSMS core -->
      <div class="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        <div class="flex flex-col items-center">
          <div class="flex h-12 w-12 items-center justify-center rounded-2xl"
               style="background: linear-gradient(135deg, var(--ac-blue), var(--ac-violet)); box-shadow: 0 0 26px color-mix(in srgb, var(--ac-blue) 45%, transparent); border: 1px solid rgba(255,255,255,0.25);">
            <Icon name="network" size={21} />
          </div>
          <span class="mono mt-1.5 rounded-md px-1.5 py-0.5 text-[8.5px] font-bold" style="background: var(--surface-solid); border: 1px solid var(--border-strong); color: var(--text-2);">CSMS CORE</span>
        </div>
      </div>
      <!-- station nodes -->
      {#each stations as st (st.id)}
        <button class="group absolute z-10 -translate-x-1/2 -translate-y-1/2" style={`left:${st.x}%; top:${st.y}%;`} on:click={() => openStation(st)} title={st.name}>
          <span class={`status-dot mx-auto block ${st.status === 'UNDER_ATTACK' ? 'dot-red' : st.status === 'SUSPICIOUS' ? 'dot-amber' : 'dot-emerald'}`}
                style="width:14px;height:14px;">
            {#if st.status === 'UNDER_ATTACK'}<span class="ping-ring" style="color: var(--ac-red);"></span>{/if}
          </span>
          <span class="mono mt-1 block whitespace-nowrap rounded-md px-1.5 py-0.5 text-[8.5px] font-bold opacity-90 transition group-hover:opacity-100"
                style="background: var(--surface-solid); border: 1px solid var(--border-strong); color: var(--text-1);">{st.id.replace('EV-CS-', 'CS-')}</span>
        </button>
      {/each}
    </div>
  </Panel>

  <!-- station cards -->
  <div class="xl:col-span-2">
    {#if stations.length === 0}
      <Panel><div class="skeleton h-[300px] rounded-xl"></div></Panel>
    {:else}
      <div class="grid grid-cols-1 gap-3 md:grid-cols-2 stagger">
        {#each stations as st (st.id)}
          {@const pct = loadPct(st)}
          <div class="panel panel-hover p-4 cursor-pointer" role="button" tabindex="0"
               style={`--pc: ${st.status === 'UNDER_ATTACK' ? 'var(--ac-red)' : st.status === 'SUSPICIOUS' ? 'var(--ac-amber)' : 'var(--ac-emerald)'};`}
               on:click={() => openStation(st)}
               on:keydown={(e) => (e.key === 'Enter' || e.key === ' ') && openStation(st)}
               class:panel-accent={st.status === 'UNDER_ATTACK'}>
            <div class="flex items-start justify-between gap-2 pb-2.5" style="border-bottom: 1px solid var(--border);">
              <div class="min-w-0">
                <span class="mono text-[10px] font-bold" style="color: var(--ac-cyan)">{st.id}</span>
                <div class="font-display truncate text-[13.5px] font-bold txt-1">{st.name}</div>
                <div class="mono flex items-center gap-1 text-[9.5px] txt-3"><Icon name="map-pin" size={9} /> {st.location || (st.name || '').split('â€”').pop()}</div>
              </div>
              <span class={`status-dot ${st.status === 'UNDER_ATTACK' ? 'dot-red' : st.status === 'SUSPICIOUS' ? 'dot-amber' : 'dot-emerald'}`}></span>
            </div>

            <div class="mt-2.5 flex items-center justify-between font-mono text-[9.5px]">
              <span class="txt-3">Load {pct}% of {st.max_power} kW</span>
              <span class="font-bold" style={`color: ${pct > 80 ? 'var(--ac-amber)' : 'var(--ac-cyan)'}`}>{Number(st.current_power || 0).toFixed(1)} / {st.max_power} kW</span>
            </div>
            <div class="progress-track mt-1">
              <div class="progress-fill" style={`width:${pct}%; --pf: ${pct > 80 ? 'linear-gradient(90deg,var(--ac-amber),var(--ac-red))' : 'linear-gradient(90deg,var(--ac-cyan),var(--ac-blue))'};`}></div>
            </div>

            <div class="mono mt-3 grid grid-cols-2 gap-2 text-[9.5px]">
              <div class="rounded-lg px-2 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);"><span class="txt-3">Voltage</span> <b class="txt-1">{Number(st.current_voltage || 230).toFixed(0)} V</b></div>
              <div class="rounded-lg px-2 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);"><span class="txt-3">Current</span> <b class="txt-1">{Number(st.current_current || 32).toFixed(0)} A</b></div>
              <div class="rounded-lg px-2 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);"><span class="txt-3">Sessions</span> <b class="txt-1">{st.active_sessions ?? 0}</b></div>
              <div class="rounded-lg px-2 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);"><span class="txt-3">Energy</span> <b class="txt-1">{Number(st.total_energy_kwh || 0).toFixed(0)} kWh</b></div>
            </div>

            <div class="mt-2.5 flex items-center justify-between gap-2">
              <span class="badge {st.status === 'UNDER_ATTACK' ? 'sev-critical' : st.status === 'SUSPICIOUS' ? 'sev-medium' : 'sev-ok'}">
                {st.status === 'UNDER_ATTACK' ? 'COMPROMISED' : st.status === 'SUSPICIOUS' ? 'WARNING' : 'SECURE'}
              </span>
              <span class="mono truncate text-[9.5px] txt-3">last: {st.last_attack_type || st.recent_alert?.detected_attack_type || 'None'}</span>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<!-- Station drawer -->
{#if selected}
  <div class="fixed inset-0 z-[85] flex justify-end"
       style="background: color-mix(in srgb, var(--bg-0) 72%, transparent); backdrop-filter: blur(5px);"
       role="dialog" aria-modal="true" tabindex="-1"
       on:click|self={() => (selected = null)}
       on:keydown={(e) => { if (e.key === 'Escape') selected = null; }}
       transition:fade={{ duration: 140 }}>
    <div class="panel m-3 flex h-[calc(100%-24px)] w-[min(480px,94vw)] flex-col overflow-hidden"
         transition:fly={{ x: 480, duration: 300 }} style="border-radius: 18px;">
      <div class="flex items-center justify-between border-b p-4" style="border-color: var(--border);">
        <div class="min-w-0">
          <div class="mono text-[10px] font-bold" style="color: var(--ac-cyan)">{selected.id}</div>
          <div class="font-display truncate text-[15px] font-bold txt-1">{selected.name}</div>
        </div>
        <span class="badge {selected.status === 'UNDER_ATTACK' ? 'sev-critical' : selected.status === 'SUSPICIOUS' ? 'sev-medium' : 'sev-ok'}">
          {selected.status === 'UNDER_ATTACK' ? 'COMPROMISED' : selected.status === 'SUSPICIOUS' ? 'WARNING' : 'SECURE'}
        </span>
        <button class="btn btn-icon btn-soft ml-2" on:click={() => (selected = null)}>
          <Icon name="x" size={15} />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-4">
        {#if detailData}
          <div class="mono grid grid-cols-2 gap-2.5 text-[10px] stagger">
            {#each [['Type', selected.type], ['Max power', `${selected.max_power} kW`],
                    ['Voltage', `${Number(selected.current_voltage || 0).toFixed(1)} V`], ['Current', `${Number(selected.current_current || 0).toFixed(1)} A`],
                    ['Power draw', `${Number(selected.current_power || 0).toFixed(1)} kW`], ['Sessions', String(selected.active_sessions ?? 'â€”')],
                    ['Energy total', `${Number(selected.total_energy_kwh || 0).toFixed(0)} kWh`], ['Packets', String(selected.network_packet_count ?? 'â€”')]] as [k, v] (k)}
              <div class="rounded-xl px-3 py-2.5" style="background: var(--surface-dim); border: 1px solid var(--border);">
                <div class="txt-3 uppercase tracking-wider text-[9px]">{k}</div>
                <div class="mt-0.5 font-bold txt-1">{v}</div>
              </div>
            {/each}
          </div>

          <!-- Inject attack buttons -->
          <div class="mt-4 rounded-xl p-3" style="background: var(--surface-dim); border: 1px solid var(--border);">
            <div class="section-label mb-2">Inject simulated attack on {selected.id}</div>
            <div class="flex flex-wrap gap-2">
              {#each [['DoS ATTACK', 'btn-danger'], ['DATA TAMPERING', 'btn-soft'], ['UNAUTHORIZED ACCESS', 'btn-soft'], ['MALWARE ACTIVITY', 'btn-ghost']] as [atk, style] (atk)}
                <button class={`btn btn-xs ${style}`} on:click={async () => {
                  pushToast('info', 'Injection queued', `${atk} â†’ ${selected.id}`);
                  await injectAttack(atk, selected.id);
                }}>
                  <Icon name="zap" size={10} /> {ATTACK_META[atk]?.short || atk}
                </button>
              {/each}
            </div>
          </div>

          <!-- alerts on this station -->
          <div class="mt-4">
            <div class="section-label mb-2">Recent alerts on this station ({detailData.alerts?.length || 0})</div>
            {#if (detailData.alerts || []).length === 0}
              <EmptyState icon="shield-check" title="No security alerts" desc="This station has no recorded intrusion alerts." />
            {:else}
              <div class="flex flex-col gap-2">
                {#each detailData.alerts as a (a.id)}
                  <div class="rounded-xl p-3" style={`background: color-mix(in srgb, var(--ac-red) 7%, transparent); border: 1px solid color-mix(in srgb, var(--ac-red) 30%, transparent);`}>
                    <div class="flex items-center justify-between gap-2">
                      <span class="mono text-[11px] font-bold" style="color: var(--ac-red)">{a.id} Â· {ATTACK_META[a.detected_attack_type]?.short || a.detected_attack_type}</span>
                      <span class="num text-[11px]" style="color: var(--ac-emerald)">{Number(a.confidence_score ?? a.confidence).toFixed(0)}%</span>
                    </div>
                    <div class="mono mt-1 text-[10px] txt-2">{a.triggered_features}</div>
                    <div class="mono mt-0.5 text-[9.5px] txt-3">{fmtTime(a.timestamp)} Â· {a.severity}</div>
                  </div>
                {/each}
              </div>
            {/if}
          </div>

          <!-- event logs -->
          <div class="mt-4">
            <div class="section-label mb-2">Recent telemetry evaluations</div>
            <div class="rounded-xl overflow-hidden" style="border: 1px solid var(--border);">
              <table class="tbl">
                <thead><tr><th>Time</th><th>Event</th><th>Prediction</th><th>Sev</th></tr></thead>
                <tbody>
                  {#each (detailData.recent_logs || []).slice(0, 12) as log (log.id)}
                    <tr>
                      <td class="txt-3">{fmtTime(log.timestamp)}</td>
                      <td class="max-w-[150px] truncate">{log.event_type}</td>
                      <td class="txt-2">{ATTACK_META[log.prediction]?.short || log.prediction}</td>
                      <td><Badge sev={(log.severity || 'low').toLowerCase()} label={log.severity} /></td>
                    </tr>
                  {:else}
                    <tr><td colspan="4" class="text-center txt-3">No evaluation logs.</td></tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        {:else}
          <div class="skeleton h-64 rounded-xl"></div>
        {/if}
      </div>
    </div>
  </div>
{/if}
