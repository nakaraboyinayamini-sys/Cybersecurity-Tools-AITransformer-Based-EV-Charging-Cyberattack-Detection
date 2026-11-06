<script>
  import { toasts } from '../lib/stores.js';
  import { fly } from 'svelte/transition';
  import Icon from './Icon.svelte';

  const sevStyle = {
    ok:      { icon: 'circle-check',  color: 'var(--ac-emerald)' },
    info:    { icon: 'info',          color: 'var(--ac-cyan)' },
    critical:{ icon: 'octagon-alert', color: 'var(--ac-red)' },
    high:    { icon: 'triangle-alert', color: 'var(--ac-orange)' },
    medium:  { icon: 'triangle-alert', color: 'var(--ac-amber)' }
  };
</script>

<div class="pointer-events-none fixed bottom-5 right-5 z-[120] flex flex-col gap-2.5">
  {#each $toasts as t (t.id)}
    <div class="toast-item pointer-events-auto" transition:fly={{ x: 60, duration: 260 }} role="status">
      <div
        class="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-lg"
        style={`background: color-mix(in srgb, ${sevStyle[t.sev]?.color || sevStyle.info.color} 14%, transparent); color: ${sevStyle[t.sev]?.color || sevStyle.info.color}; border: 1px solid color-mix(in srgb, ${sevStyle[t.sev]?.color || sevStyle.info.color} 42%, transparent);`}
      >
        <Icon name={sevStyle[t.sev]?.icon || 'info'} size={15} />
      </div>
      <div class="min-w-0">
        <div class="font-display text-[13px] font-bold" style={`color: ${sevStyle[t.sev]?.color || 'var(--text-1)'}`}>{t.title}</div>
        {#if t.msg}<div class="mt-0.5 text-[11.5px] leading-snug txt-2">{t.msg}</div>{/if}
      </div>
      <div class="mono text-[9px] txt-3">{t.sev.toUpperCase()}</div>
    </div>
  {/each}
</div>
