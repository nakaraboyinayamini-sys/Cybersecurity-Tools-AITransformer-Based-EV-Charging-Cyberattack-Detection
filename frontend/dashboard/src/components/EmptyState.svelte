<script>
  import Icon from './Icon.svelte';

  export let icon = 'inbox';
  export let title = 'Nothing here yet';
  export let desc = '';
</script>

<div class="flex flex-col items-center justify-center gap-3 py-14 text-center">
  <div class="flex h-14 w-14 items-center justify-center rounded-2xl"
       style="background: var(--surface-dim); border: 1px solid var(--border-strong); color: var(--text-3);">
    <Icon name={icon} size={26} />
  </div>
  <div class="font-display text-[15px] font-bold txt-1">{title}</div>
  {#if desc}<div class="max-w-sm text-[12px] leading-relaxed txt-3">{desc}</div>{/if}
  {#if $$slots.default}
    <div class="mt-1 flex items-center gap-2"><slot /></div>
  {/if}
</div>
