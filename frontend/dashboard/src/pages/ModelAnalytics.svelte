<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Icon from '../components/Icon.svelte';
  import Badge from '../components/Badge.svelte';
  import EmptyState from '../components/EmptyState.svelte';
  import ChartCanvas from '../components/ChartCanvas.svelte';
  import Skeleton from '../components/Skeleton.svelte';
  import { theme } from '../lib/theme.js';
  import { chartTheme, baseOptions, FONT } from '../lib/charts.js';
  import { mode, modelInfo, latencySamples, retraining, pushToast } from '../lib/stores.js';
  import { refreshModelInfo } from '../lib/live.js';
  import { api } from '../lib/api.js';
  import { ATTACK_META } from '../lib/demo.js';

  const BASELINES = [
    { name: 'SVM (RBF)',   color: 'var(--ac-slate)' },
    { name: 'LSTM',        color: 'var(--ac-blue)' },
    { name: 'CNN (1D)',    color: 'var(--ac-violet)' },
    { name: 'Transformer', color: 'var(--ac-cyan)' }
  ];

  /* Simulated comparison values â€” shown ONLY in DEMO mode, labelled as such */
  const DEMO_BENCH = {
    'SVM (RBF)':    { accuracy: 93.8, precision: 92.9, recall: 93.4, f1: 93.1, params: '48.2k',   inferMs: 1.4 },
    'LSTM':         { accuracy: 96.4, precision: 96.1, recall: 95.8, f1: 95.9, params: '96.4k',   inferMs: 4.8 },
    'CNN (1D)':     { accuracy: 97.2, precision: 97.0, recall: 96.7, f1: 96.8, params: '112.1k',  inferMs: 2.3 },
    'Transformer':  null // filled from real metrics (demo or live)
  };

  $: t = chartTheme($theme === 'dark');
  $: mi = $modelInfo;
  $: transformerRow = mi ? {
    name: 'Transformer',
    accuracy: mi.overall_metrics?.accuracy ?? null,
    precision: mi.overall_metrics?.precision ?? null,
    recall: mi.overall_metrics?.recall ?? null,
    f1: mi.overall_metrics?.f1_score ?? null,
    params: mi.demo ? '214.6k (sim)' : 'â€”',   // real param count is not published by the backend
    inferMs: medianLatency($latencySamples) ?? (mi.demo ? 11.2 : null),
    real: !mi.unavailable
  } : null;

  function medianLatency(samples) {
    if (!samples || samples.length === 0) return null;
    const s = [...samples].sort((a, b) => a - b);
    return Math.round(s[Math.floor(s.length / 2)]);
  }

  $: rows = transformerRow ? BASELINES.map((b) => {
    if (b.name === 'Transformer') return { ...b, ...transformerRow, real: transformerRow.real };
    // Baseline benchmarks ONLY exist in DEMO mode (labelled simulated).
    // In live mode they are never displayed as numbers â€” the backend doesn't benchmark them.
    const sim = $mode === 'demo' ? DEMO_BENCH[b.name] : null;
    return sim
      ? { ...b, ...sim, real: false, unavailable: false }
      : { ...b, real: false, unavailable: true };
  }) : [];

  /* comparison grouped bars */
  $: cmpData = {
    labels: ['Accuracy', 'Precision', 'Recall', 'F1-score'],
    datasets: rows.filter((r) => r.real || r.unavailable === false).map((r) => ({
      label: r.name,
      data: [r.accuracy, r.precision, r.recall, r.f1],
      backgroundColor: r.name === 'Transformer' ? 'rgba(34,211,238,0.75)' : 'rgba(139,92,246,0.45)',
      borderRadius: 6,
      maxBarThickness: 26
    }))
  };
  $: cmpOpts = {
    ...baseOptions(t, { maxX: 0, maxY: 7 }),
    scales: { x: { grid: { display: false }, ticks: { color: t.tick, font: { family: FONT, size: 10 } } },
              y: { beginAtZero: true, max: 102, grid: { color: t.grid }, border: { dash: [4, 4] }, ticks: { color: t.tick, font: { family: FONT, size: 9 }, callback: (v) => v + '%' } } }
  };

  /* confusion matrix */
  $: cm = mi?.confusion_matrix || null;
  $: cmLabels = mi?.confusion_matrix_labels || [];
  $: cmMax = cm ? Math.max(1, ...cm.flat()) : 1;

  /* loss curves */
  $: hist = mi?.training_history || null;
  $: lossData = hist ? {
    labels: hist.epochs,
    datasets: [
      { label: 'Training loss', data: hist.train_loss, borderColor: $theme === 'light' ? '#0f62fe' : '#4da3ff', borderWidth: 2, pointRadius: 0, tension: 0.35, fill: false },
      { label: 'Validation loss', data: hist.val_loss, borderColor: $theme === 'light' ? '#b45309' : '#fcd34d', borderWidth: 2, pointRadius: 0, tension: 0.35, fill: false, borderDash: [5, 4] }
    ]
  } : null;
  $: lossOpts = baseOptions(t, { maxX: 10 });

  async function retrain() {
    retraining.set(true);
    pushToast('info', 'Retraining started', 'The backend is re-training the Transformer on the synthetic dataset (this can take ~1 minute).');
    const res = await api.retrain(15, 3500);
    retraining.set(false);
    if (res.ok && res.data?.status === 'success') {
      pushToast('ok', 'Retraining complete', 'New model metrics loaded.');
      refreshModelInfo(true);
    } else {
      pushToast('high', 'Retraining failed', res.error || 'Backend reported an error â€” check server logs.');
    }
  }
</script>

<PageHeader subtitle="Transformer classifier evaluation vs baseline approaches">
  <button class="btn btn-primary btn-xs" on:click={retrain} disabled={$retraining || $mode === 'demo'} title={$mode === 'demo' ? 'Retraining requires the FastAPI backend' : 'Retrain on the backend synthetic dataset'}>
    {#if $retraining}<span class="spinner spin inline-block h-3 w-3 rounded-full border-2 border-black/30 border-t-black"></span>{:else}<Icon name="refresh-cw" size={12} />{/if}
    Retrain model
  </button>
  {#if $mode === 'demo'}<span class="badge sev-medium">Simulated benchmark</span>
  {:else}<span class="badge sev-ok">Backend evaluation data</span>{/if}
</PageHeader>

{#if mi?.unavailable}
  <div class="panel mb-4 flex items-start gap-3 p-4" style="border-left: 3px solid var(--ac-amber);">
    <Icon name="triangle-alert" size={16} />
    <div>
      <div class="font-display text-[13px] font-bold txt-1">Backend metrics unavailable</div>
      <p class="mt-0.5 text-[11.5px] txt-2">/api/model/info returned an error â€” the model may not be trained yet. Showing simulated values labelled as DEMO data; no genuine metrics available.</p>
    </div>
  </div>
{/if}

{#if !mi}
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-3">
    <div class="skeleton h-[300px] rounded-2xl xl:col-span-2"></div>
    <div class="skeleton h-[300px] rounded-2xl"></div>
  </div>
{:else}
  <div class="grid grid-cols-1 gap-4">
    <!-- comparison table -->
    <Panel title="Classifier comparison" subtitle={mi.demo ? 'Simulated benchmark labelled DEMO â€” Transformer row mirrors the configured demo metrics' : 'Real backend metrics for the Transformer; baselines not measured by this backend'} accent="var(--ac-cyan)">
      <div class="overflow-x-auto rounded-xl" style="border: 1px solid var(--border);">
        <table class="tbl">
          <thead>
            <tr><th>Model</th><th class="text-right">Accuracy</th><th class="text-right">Precision</th><th class="text-right">Recall</th><th class="text-right">F1-score</th><th class="text-right">Params</th><th class="text-right">Inference</th><th>Verdict</th></tr>
          </thead>
          <tbody>
            {#each rows as r (r.name)}
              <tr class={r.best ? '' : ''}>
                <td>
                  <span class="mono flex items-center gap-2 font-bold" style={`color: ${r.name === 'Transformer' ? 'var(--ac-cyan)' : 'var(--text-2)'}`}>
                    <span class={`status-dot ${r.name === 'Transformer' ? 'dot-cyan' : 'dot-slate'}`}></span>{r.name}
                    {#if !r.real && r.name !== 'Transformer'}<span class="mono text-[8.5px] txt-3">(simulated)</span>{/if}
                  </span>
                </td>
                <td class="num text-right">{r.accuracy == null ? 'â€”' : r.accuracy.toFixed(1) + '%'}</td>
                <td class="num text-right">{r.precision == null ? 'â€”' : r.precision.toFixed(1) + '%'}</td>
                <td class="num text-right">{r.recall == null ? 'â€”' : r.recall.toFixed(1) + '%'}</td>
                <td class="num text-right" style={r.name === 'Transformer' ? 'color: var(--ac-cyan)' : ''}>{r.f1 == null ? 'â€”' : r.f1.toFixed(1) + '%'}</td>
                <td class="num text-right txt-3">{r.params || 'â€”'}</td>
                <td class="num text-right txt-3">{r.inferMs == null ? 'â€”' : r.inferMs + ' ms'}</td>
                <td>
                  {#if r.real}<Badge sev="ok" label={mi.demo ? 'demo classifier (simulated)' : 'Deployed model'} />
                  {:else if r.unavailable}<span class="mono text-[9px] txt-3">not benchmarked by backend</span>
                  {:else}<Badge sev="info" label="baseline (demo)" />{/if}
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="mono mt-2.5 flex items-start gap-1.5 text-[9.5px] leading-relaxed txt-3">
        <Icon name="info" size={11} />
        {@html mi.demo
          ? 'All values in this table are <b style="color:var(--ac-amber)">simulated</b> and exist for interface demonstration only.'
          : 'Only the Transformer is evaluated by this backend. SVM/LSTM/CNN rows show "not benchmarked by backend" â€” the UI never fabricates their numbers.'}
      </p>
      <div class="mt-3">
        <ChartCanvas type="bar" data={cmpData} options={cmpOpts} height={220} />
      </div>
    </Panel>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <!-- confusion matrix -->
      <Panel title="Confusion matrix" subtitle={`${mi.evaluation_mode || ''} Â· ${mi.training_samples ?? 'â€”'} train / ${mi.validation_samples ?? 'â€”'} val`} accent="var(--ac-emerald)">
        {#if cm}
          <div class="overflow-x-auto">
            <table class="tbl text-center">
              <thead>
                <tr><th class="text-left">True â†“ / Pred â†’</th>
                {#each cmLabels as l (l)}<th class="text-center max-w-[64px] truncate" title={l}>{(ATTACK_META[l]?.short) || l.replace(' ATTACK', '').slice(0, 7)}</th>{/each}</tr>
              </thead>
              <tbody>
                {#each cm as row, ri (ri)}
                  <tr>
                    <td class="max-w-[92px] truncate text-left font-bold txt-2" title={cmLabels[ri]}>{(ATTACK_META[cmLabels[ri]]?.short) || cmLabels[ri].replace(' ATTACK', '').slice(0, 9)}</td>
                    {#each row as v, ci (ci)}
                      {@const diag = ri === ci}
                      <td class="num text-center">
                        <span class="block rounded-lg px-2.5 py-1.5 transition-colors"
                          style={v === 0
                            ? 'color: var(--text-3); background: transparent; border: 1px dashed var(--border);'
                            : `background: color-mix(in srgb, ${diag ? 'var(--ac-emerald)' : 'var(--ac-red)'} ${Math.round((v / cmMax) * 34)}%, transparent); color: ${diag ? 'var(--ac-emerald)' : 'var(--ac-red)'}; border: 1px solid color-mix(in srgb, ${diag ? 'var(--ac-emerald)' : 'var(--ac-red)'} 40%, transparent);`}>
                          {v}
                        </span>
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        {:else}
          <EmptyState icon="layers" title="No confusion matrix" desc="Backend did not return evaluation data." />
        {/if}
      </Panel>

      <!-- loss curve -->
      <Panel title="Training & validation loss" subtitle={hist ? `${hist.epochs?.length ?? 0} epochs recorded` : ''} accent="var(--ac-purple)">
        {#if lossData}
          <ChartCanvas type="line" data={lossData} options={lossOpts} height={238} />
        {:else}
          <EmptyState icon="chart-line" title="No training history" desc="Backend did not include the training curve." />
        {/if}
        <div class="mono mt-2 flex flex-wrap gap-3 text-[9.5px] txt-3">
          <span>Loss curves are produced by the backend trainer â€” never synthesized by the UI.</span>
        </div>
      </Panel>

      <!-- per-class breakdown -->
      <Panel title="Per-class metrics" subtitle="Precision / recall / F1 across classes" accent="var(--ac-blue)">
        <div class="overflow-x-auto rounded-xl" style="border: 1px solid var(--border);">
          <table class="tbl">
            <thead><tr><th>Class</th><th class="text-right">Precision</th><th class="text-right">Recall</th><th class="text-right">F1</th><th class="text-right">Support</th></tr></thead>
            <tbody>
              {#each Object.entries(mi.per_class_metrics || {}) as [c, m] (c)}
                <tr>
                  <td>
                    <span class="mono flex items-center gap-2 text-[11px] font-bold txt-1">
                      <span class="h-2 w-2 rounded-full" style={`background: ${ATTACK_META[c]?.hex || '#94a3b8'};`}></span>{ATTACK_META[c]?.label || c}
                    </span>
                  </td>
                  <td class="num text-right">{m.precision?.toFixed(1)}%</td>
                  <td class="num text-right">{m.recall?.toFixed(1)}%</td>
                  <td class="num text-right" style="color: var(--ac-cyan)">{m.f1_score?.toFixed(1)}%</td>
                  <td class="num text-right txt-3">{m.support}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </Panel>

      <!-- inference latency -->
      <Panel title="Inference latency" subtitle="Measured end-to-end on injected events (network inclusive)" accent="var(--ac-amber)">
        {#if $mode === 'demo'}
          <div class="flex items-baseline gap-2">
            <span class="num text-4xl" style="color: var(--ac-amber)">11.2</span><span class="mono text-[12px] txt-3">ms Â· simulated</span>
          </div>
          <p class="mono mt-2 text-[9.5px] txt-3">DEMO value â€” connect the backend for measured timings.</p>
        {:else if $latencySamples.length > 0}
          <div class="flex items-baseline gap-2">
            <span class="num text-4xl" style="color: var(--ac-amber)">{medianLatency($latencySamples)}</span>
            <span class="mono text-[12px] txt-3">ms median Â· {$latencySamples.length} samples</span>
          </div>
          <div class="mt-2.5 flex items-end gap-[3px]">
            {#each $latencySamples.slice(-36) as s, i (i)}
              {@const h = Math.max(3, Math.min(100, (s / Math.max(...$latencySamples)) * 100))}
              <div class="w-full rounded-sm" style={`height:${h}px; background: color-mix(in srgb, var(--ac-amber) ${35 + h / 2.4}%, transparent);`}></div>
            {/each}
          </div>
          <p class="mono mt-2 text-[9.5px] txt-3">REST round-trip per /api/telemetry/simulate call. Model-only latency is not reported by this backend â€” the chart shows measured requestâ†’response time.</p>
        {:else}
          <EmptyState icon="timer" title="No latency samples yet" desc="Inject telemetry events to measure round-trip inference timing." />
        {/if}
      </Panel>
    </div>
  </div>
{/if}
