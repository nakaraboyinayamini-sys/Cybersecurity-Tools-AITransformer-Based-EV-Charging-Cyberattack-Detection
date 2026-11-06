<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Badge from '../components/Badge.svelte';
  import Icon from '../components/Icon.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import ConfidenceRing from '../components/ConfidenceRing.svelte';
  import { mode, events, backendInfo, modelInfo } from '../lib/stores.js';
  import { injectAttack } from '../lib/live.js';
  import { ATTACK_META, TAXONOMY, LIVE_CLASSES } from '../lib/demo.js';
  import { fmtTime, fmtDateTime, fmtNum } from '../lib/format.js';

  let injecting = null;

  const SEV_COLOR = { NORMAL: 'emerald', 'DoS ATTACK': 'red', 'DATA TAMPERING': 'amber', 'UNAUTHORIZED ACCESS': 'orange', 'FALSE CHARGING': 'cyan', 'MALWARE ACTIVITY': 'purple' };

  $: current = $events[0] || null;
  $: classes = $mode === 'demo' ? [...LIVE_CLASSES, 'FALSE CHARGING'] : LIVE_CLASSES;
  $: probs = current?.probabilities || {};
  $: entries = classes.map((c) => ({ cls: c, val: Number(probs[c] ?? 0) })).sort((a, b) => b.val - a.val);
  $: topAttn = Object.entries(current?.attention_weights || {}).sort((a, b) => b[1] - a[1]).slice(0, 8);
  $: anomalyScore = anomaly(current);

  function anomaly(ev) {
    if (!ev) return null;
    const f = ev.extracted_features || {};
    const v1 = Math.min(1, (Number(f.traffic_intensity) || 0) / 8);
    const v2 = Number(f.auth_fail_rate) || 0;
    const v3 = Math.min(1, (Number(f.response_time_ms) || 0) / 500);
    const v4 = 1 - (Number(f.integrity_score) || 1);
    const v5 = ev.prediction === 'NORMAL' ? 0 : 0.99 * (0.5 + (Number(ev.confidence) || 0) / 200);
    const score = Math.round(((v1 * 0.3 + v2 * 0.2 + v3 * 0.15 + v4 * 0.35) * 0.65 + v5 * 0.35) * 100);
    return Math.max(2, Math.min(99, score));
  }

  const STAGES = [
    { id: 'stage_1_injection', icon: 'plug-zap', name: 'DATA INJECTION', sub: 'Telemetry & OCPP ingest' },
    { id: 'stage_2_analysis', icon: 'radar', name: 'TRAFFIC ANALYSIS', sub: 'Volume, latency, RPS' },
    { id: 'stage_3_features', icon: 'layers', name: 'FEATURE EXTRACTION', sub: '16 engineered features' },
    { id: 'stage_4_transformer', icon: 'cpu', name: 'TRANSFORMER', sub: 'Multi-head self-attention' },
    { id: 'stage_5_alert', icon: 'siren', name: 'ALERT', sub: 'Severity & response' }
  ];

  $: activeStage = stageActive(current);
  function stageActive(ev) {
    if (!ev) return 0;
    return 4; // all five stages completed for a processed event
  }

  async function inject(type) {
    injecting = type;
    await injectAttack(type);
    injecting = null;
  }

  const FEATURE_LABELS = {
    voltage_dev: 'Î”Voltage', energy_rate_dev: 'Î”Energy consistency', packet_rate: 'Packet rate',
    request_freq: 'Request freq', response_time_ms: 'Response time', auth_fail_rate: 'Auth failures',
    command_freq: 'Command freq', integrity_score: 'Integrity', traffic_intensity: 'Traffic intensity',
    protocol_type_idx: 'OCPP type', station_load_factor: 'Load factor'
  };
</script>

<PageHeader subtitle="Multi-head self-attention classifier Â· explainable AI Â· severity-aware alerting">
  <button class="btn btn-soft btn-xs" on:click={() => inject('NORMAL')} disabled={injecting !== null}>
    {#if injecting === 'NORMAL'}<span class="spinner spin inline-block h-3 w-3 rounded-full border-2" style="border-top-color: var(--ac-cyan);"> </span>{:else}<Icon name="shield-check" size={12} />{/if}
    Inject normal telemetry
  </button>
  <button class="btn btn-primary btn-xs" on:click={() => inject('RANDOM')} disabled={injecting !== null}>
    {#if injecting === 'RANDOM'}<span class="spinner spin inline-block h-3 w-3 rounded-full border-2" style="border-top-color: #04121a;"></span>
    {:else}<Icon name="play" size={12} />{/if}
    Random event
  </button>
  {#each TAXONOMY as t (t.type)}
    <button class={`btn btn-xs ${SEV_COLOR[t.type] === 'red' ? 'btn-danger' : SEV_COLOR[t.type] === 'purple' ? 'btn-ghost' : 'btn-soft'}`}
            on:click={() => inject(t.type)} disabled={injecting !== null}>
      <Icon name="zap" size={11} /> {ATTACK_META[t.type]?.short || t.type}
    </button>
  {/each}
</PageHeader>

<div class="grid grid-cols-1 gap-4 xl:grid-cols-4">
  <!-- LEFT COLUMN -->
  <div class="flex flex-col gap-4 xl:col-span-1">
    <Panel title="Transformer classifier" accent="var(--ac-purple)" eye>
      <div class="flex items-center gap-3">
        <span class="flex h-11 w-11 flex-none items-center justify-center rounded-xl"
              style="background: color-mix(in srgb, var(--ac-purple) 14%, transparent); color: var(--ac-purple); border: 1px solid color-mix(in srgb, var(--ac-purple) 30%, transparent);">
          <Icon name="brain-circuit" size={22} />
        </span>
        <div class="min-w-0">
          <div class="font-display text-[14px] font-bold txt-1">Tabular Transformer</div>
          <div class="mono text-[10px] txt-3">Encoder Â· multi-head attention</div>
        </div>
        <span class="status-dot ml-auto {$backendInfo?.model_loaded === false ? 'dot-red' : 'dot-emerald'}"></span>
      </div>
      <div class="mono mt-3 grid grid-cols-2 gap-2 text-[10px] txt-2">
        <div class="rounded-lg px-2.5 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);">Layer size <span class="txt-1 font-bold">{$modelInfo?.architecture?.d_model ?? 'â€”'}</span></div>
        <div class="rounded-lg px-2.5 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);">Attention heads <span class="txt-1 font-bold">{$modelInfo?.architecture?.n_heads ?? 'â€”'}</span></div>
        <div class="rounded-lg px-2.5 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);">Encoder layers <span class="txt-1 font-bold">{$modelInfo?.architecture?.n_layers ?? 'â€”'}</span></div>
        <div class="rounded-lg px-2.5 py-1.5" style="background: var(--surface-dim); border: 1px solid var(--border);">Mode <span class="txt-1 font-bold">{$mode === 'demo' ? 'SIM' : 'LIVE'}</span></div>
      </div>
      <p class="mono mt-3 rounded-lg px-3 py-2 text-[10px] leading-relaxed"
         style="background: color-mix(in srgb, var(--ac-amber) 8%, transparent); border: 1px solid color-mix(in srgb, var(--ac-amber) 30%, transparent); color: var(--ac-amber);">
        âš  Confidence reflects the current prediction strength â€” it is <b>not model accuracy</b>.
      </p>
    </Panel>

    <Panel title="Attack taxonomy" subtitle="Detected vectors & severity policy" accent="var(--ac-red)">
      <div class="flex flex-col gap-2">
        {#each TAXONOMY.slice(0, $mode === 'demo' ? 5 : 4) as t, i (t.type)}
          {@const meta = ATTACK_META[t.type]}
          <div class="rounded-xl p-3" style={`background: color-mix(in srgb, ${meta.hex} 8%, transparent); border: 1px solid color-mix(in srgb, ${meta.hex} 34%, transparent);`}>
            <div class="flex items-center justify-between gap-2">
              <span class="mono text-[11px] font-bold" style={`color: ${meta.hex}`}>{meta.label}</span>
              <Badge sev={t.severity.toLowerCase()} label={t.severity} />
            </div>
            <p class="mt-1 text-[10.5px] leading-snug txt-2">{t.desc}</p>
          </div>
        {/each}
      </div>
    </Panel>
  </div>

  <!-- RIGHT COLUMN -->
  <div class="flex flex-col gap-4 xl:col-span-3">
    <!-- Latest prediction hero -->
    {#if !current}
      <Panel title="Latest classification" accent="var(--ac-cyan)">
        <EmptyState icon="scan-eye" title="Waiting for the first inference"
          desc="Inject a telemetry event above â€” the Transformer will classify it in real time and surface triggering features." />
      </Panel>
    {:else}
      {@const meta = ATTACK_META[current.prediction] || { hex: '#94a3b8', label: current.prediction }}
      <div class="panel panel-accent p-5" style={`--pc: ${meta.hex};`}>
        <div class="flex flex-col gap-5 lg:flex-row lg:items-center">
          <ConfidenceRing value={current.confidence || 0}
                          colorVar={current.prediction === 'NORMAL' ? 'emerald' : SEV_COLOR[current.prediction] === 'orange' ? 'amber' : SEV_COLOR[current.prediction] || 'red'}
                          size={128} label="CONFIDENCE" />

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <span class="status-dot {current.prediction === 'NORMAL' ? 'dot-emerald' : 'dot-red'}">
                {#if current.prediction !== 'NORMAL'}<span class="ping-ring" style="color: var(--ac-red);"></span>{/if}
              </span>
              <h3 class="font-display text-2xl font-bold tracking-tight" style={`color: ${current.prediction === 'NORMAL' ? 'var(--ac-emerald)' : meta.hex}`}>
                {meta.label}
              </h3>
              <Badge sev={current.severity?.toLowerCase()} label={current.severity || 'N/A'} pulse={current.prediction !== 'NORMAL'} />
              <span class="mono text-[10px] txt-3">{fmtDateTime(current.raw_telemetry?.timestamp)}</span>
            </div>

            <div class="mono mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px]">
              <span class="txt-3">Station <span class="font-bold txt-1">{current.raw_telemetry?.charging_station_id || 'â€”'}</span></span>
              <span class="txt-3">EV <span class="txt-2">{current.raw_telemetry?.ev_id || 'â€”'}</span></span>
              <span class="txt-3">OCPP <span class="txt-2">{current.raw_telemetry?.protocol_message_type || 'â€”'}</span></span>
              <span class="txt-3">Packets <span class="txt-2">{fmtNum(current.raw_telemetry?.network_packet_count)}</span></span>
              <span class="txt-3">RPS <span class="txt-2">{fmtNum(current.raw_telemetry?.request_frequency)}</span></span>
              <span class="txt-3">Latency <span class={(Number(current.raw_telemetry?.response_time) > 300) ? 'font-bold' : ''} style={(Number(current.raw_telemetry?.response_time) > 300) ? 'color: var(--ac-red)' : 'color: var(--text-2)'}>{fmtNum(current.raw_telemetry?.response_time)} ms</span></span>
            </div>

            <!-- anomaly score -->
            <div class="mt-3.5">
              <div class="mb-1 flex items-center justify-between">
                <span class="section-label">Anomaly detection score</span>
                <span class="num text-[12px]" style={`color: ${anomalyScore > 70 ? 'var(--ac-red)' : anomalyScore > 40 ? 'var(--ac-amber)' : 'var(--ac-emerald)'}`}>{anomalyScore}/100</span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style={`width:${anomalyScore}%; --pf: ${anomalyScore > 70 ? 'var(--ac-red)' : anomalyScore > 40 ? 'var(--ac-amber)' : 'var(--ac-emerald)'};`}></div>
              </div>
              <p class="mono mt-1 text-[9.5px] txt-3">Composite of traffic intensity, integrity deviation, auth failures & prediction class.</p>
            </div>

            {#if current.alert}
              <div class="mt-3.5 rounded-xl p-3"
                   style={`background: color-mix(in srgb, var(--ac-red) 8%, transparent); border: 1px solid color-mix(in srgb, var(--ac-red) 32%, transparent);`}>
                <div class="mono flex items-center gap-2 text-[10.5px] font-bold" style="color: var(--ac-red)">
                  <Icon name="siren" size={12} /> INTRUSION ALERT {current.alert.id}
                </div>
                <div class="mono mt-1 text-[10.5px] txt-2"><span class="txt-3">Triggered features: </span>{current.alert.triggered_features}</div>
                <div class="mono mt-1 text-[10.5px]"><span class="txt-3">Recommended response: </span><span style="color: var(--ac-amber)">{current.alert.recommended_response}</span></div>
              </div>
            {/if}
          </div>
        </div>

        <!-- probability distribution -->
        <div class="mt-5">
          <div class="section-label mb-2">5-class softmax distribution</div>
          <div class="grid grid-cols-2 gap-2 md:grid-cols-5">
            {#each entries as e (e.cls)}
              {@const m = ATTACK_META[e.cls] || { hex: '#94a3b8', label: e.cls }}
              <div class="rounded-lg p-2" style={`background: color-mix(in srgb, ${m.hex} ${e.val > 20 ? 10 : 4}%, transparent); border: 1px solid color-mix(in srgb, ${m.hex} ${e.val > 20 ? 34 : 16}%, transparent);`}>
                <div class="flex items-baseline justify-between gap-1">
                  <span class="mono truncate text-[10px]" style={`color: ${m.hex}`}>{ATTACK_META[e.cls]?.short || e.cls}</span>
                  <span class="num text-[12px] txt-1">{e.val}%</span>
                </div>
                <div class="mt-1.5 h-[5px] w-full rounded-full overflow-hidden" style="background: color-mix(in srgb, var(--text-3) 16%, transparent);">
                  <div class="h-full rounded-full" style={`width: ${e.val}%; background: ${m.hex}; transition: width .8s var(--ease-expo);`}></div>
                </div>
              </div>
            {/each}
          </div>
        </div>
      </div>

      <!-- attention explainability + pipeline -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Top triggering features" subtitle="Self-attention weights â€” [CLS] token â†’ feature tokens" accent="var(--ac-purple)">
          <div class="flex flex-col gap-2.5">
            {#each topAttn as [f, w] (f)}
              <div>
                <div class="mb-1 flex items-center justify-between">
                  <span class="mono text-[10.5px] txt-2">{FEATURE_LABELS[f] || f}</span>
                  <span class="num text-[11px]" style="color: var(--ac-purple)">{Number(w).toFixed(1)}%</span>
                </div>
                <div class="progress-track" style="height:5px;">
                  <div class="progress-fill" style={`width:${w}%; --pf: linear-gradient(90deg, var(--ac-purple), var(--ac-cyan));`}></div>
                </div>
              </div>
            {/each}
          </div>
        </Panel>

        <Panel title="Pipeline trace" subtitle="Stage status for the current inference" accent="var(--ac-cyan)">
          <div class="flex flex-col gap-2.5">
            {#each STAGES as s, i (s.id)}
              {@const payload = current?.pipeline_trace?.[s.id]}
              <div class="flex items-center gap-3 rounded-xl px-3 py-2.5"
                   style={`border: 1px solid ${i <= activeStage ? 'color-mix(in srgb, var(--ac-cyan) 30%, transparent)' : 'var(--border)'}; background: ${i <= activeStage ? 'color-mix(in srgb, var(--ac-cyan) 6%, transparent)' : 'transparent'};`}>
                <span class={`flex h-8 w-8 flex-none items-center justify-center rounded-lg ${i <= activeStage ? '' : 'opacity-50'}`}
                      style={`background: ${i <= activeStage ? 'color-mix(in srgb, var(--ac-cyan) 15%, transparent)' : 'var(--surface-dim)'}; color: ${i <= activeStage ? 'var(--ac-cyan)' : 'var(--text-3)'};`}>
                  <Icon name={s.icon} size={15} />
                </span>
                <div class="min-w-0 flex-1">
                  <div class="mono text-[10.5px] font-bold txt-1">{s.name}</div>
                  <div class="mono truncate text-[9.5px] txt-3">
                    {#if i === 0}{payload?.station_id ? `${payload.station_id} Â· ${payload.protocol || ''}` : s.sub}
                    {:else if i === 1}{payload?.network_packets != null ? `${fmtNum(payload.network_packets)} pkt Â· ${fmtNum(payload.response_time_ms)} ms` : s.sub}
                    {:else if i === 2}{payload ? '16 features extracted âœ“' : s.sub}
                    {:else if i === 3}{payload ? `${ATTACK_META[payload.prediction]?.short || payload.prediction} Â· ${payload.confidence}%` : s.sub}
                    {:else if i === 4}{payload ? `ALERT ${payload.id} Â· ${payload.severity}` : (current?.prediction === 'NORMAL' ? 'No alert â€” nominal' : s.sub)}
                    {/if}
                  </div>
                </div>
                <span class="mono text-[9px] {i <= activeStage ? '' : 'opacity-40'}" style="color: var(--ac-cyan)">{i <= activeStage ? 'âœ“' : 'â—‹'}</span>
              </div>
            {/each}
          </div>
        </Panel>
      </div>

      <!-- recent predictions -->
      <Panel title="Recent predictions" subtitle="Last classifications by the Transformer" accent="var(--ac-blue)">
        <div class="max-h-[250px] overflow-auto" style="border:1px solid var(--border); border-radius: 12px;">
          <table class="tbl">
            <thead><tr><th>Time</th><th>Station</th><th>Prediction</th><th>Confidence</th><th>Severity</th></tr></thead>
            <tbody>
              {#each $events.slice(0, 12) as e, i (e.raw_telemetry?.timestamp + e.prediction + i)}
                <tr>
                  <td class="txt-3">{fmtTime(e.raw_telemetry?.timestamp)}</td>
                  <td class="txt-1">{e.raw_telemetry?.charging_station_id}</td>
                  <td>
                    <span class="badge" style={`border-color: color-mix(in srgb, ${ATTACK_META[e.prediction]?.hex || '#94a3b8'} 40%, transparent); color: ${ATTACK_META[e.prediction]?.hex || 'var(--text-2)'}; background: color-mix(in srgb, ${ATTACK_META[e.prediction]?.hex || '#94a3b8'} 10%, transparent);`}>
                      {ATTACK_META[e.prediction]?.short || e.prediction}
                    </span>
                  </td>
                  <td class="num" style="color: var(--ac-emerald)">{e.confidence}%</td>
                  <td><Badge sev={e.severity?.toLowerCase()} label={e.severity} /></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </Panel>
    {/if}
  </div>
</div>
