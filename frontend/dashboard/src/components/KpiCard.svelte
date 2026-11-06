<script>
  import { tweened } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import Icon from './Icon.svelte';
  import Sparkline from './Sparkline.svelte';

  export let label = 'Metric';
  export let value = 0;
  export let icon = 'activity';
  export let colorVar = 'cyan';        // tailwind-style key into --ac-*
  export let delta = null;             // % change
  export let trend = [];               // history values for sparkline
  export let unavailable = false;      // metric not reportable in current mode
  export let suffix = '';

  const n = tweened(0, { duration: 850, easing: cubicOut });
  $: n.set(Number.isFinite(value) ? value : 0);
  $: shown = unavailable ? 'â€”' : Number.isInteger(value) ? $n.toFixed(0) : $n.toFixed(1);
</script>

<div class="panel panel-hover panel-accent kpi-card p-4" style={`--pc: var(--ac-${colorVar});`}>
  <div class="mb-2.5 flex items-start justify-between gap-2">
    <div class="kpi-icon" style={`--ac: var(--ac-${colorVar}); color: var(--ac-${colorVar}); background: color-mix(in srgb, var(--ac-${colorVar}) 13%, transparent); border-color: color-mix(in srgb, var(--ac-${colorVar}) 24%, transparent);`}>
      <Icon name={icon} size={19} />
    </div>
    <div class="flex items-center gap-1.5">
      {#if unavailable}
        <span class="chip" title="Requires an authorized mitigation backend">
          <Icon name="lock" size={11} /> N/A
        </span>
      {:else if delta !== null && delta !== undefined}
        <span class="mono flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold"
              style={`color:${delta >= 0 ? 'var(--ac-emerald)' : 'var(--ac-red)'}; background: color-mix(in srgb, ${delta >= 0 ? 'var(--ac-emerald)' : 'var(--ac-red)'} 10%, transparent); border: 1px solid color-mix(in srgb, ${delta >= 0 ? 'var(--ac-emerald)' : 'var(--ac-red)'} 30%, transparent);`}
              title="Change since session start">
          <Icon name={delta >= 0 ? 'trending-up' : 'trending-down'} size={11} />
          {delta >= 0 ? '+' : ''}{delta}%
        </span>
      {/if}
    </div>
  </div>

  <div class="num flex items-baseline gap-1 text-[26px] leading-none" style={`color: var(--ac-${colorVar});`}>
    <span>{shown}</span>
    {#if suffix}<span class="text-[13px] font-semibold opacity-70">{suffix}</span>{/if}
  </div>
  <div class="mt-2 flex items-end justify-between gap-2">
    <span class="section-label">{label}</span>
    {#if trend && trend.length > 2 && !unavailable}
      <Sparkline data={trend} {colorVar} width={84} height={26} />
    {/if}
  </div>
</div>

<style>
  .kpi-card :global(.panel-accent::before) {}
</style>
