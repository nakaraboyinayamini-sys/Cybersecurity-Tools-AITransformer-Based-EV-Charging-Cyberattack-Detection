<script>
  import { fly } from 'svelte/transition';
  export let title = '';
  export let subtitle = '';
</script>

<div class="mb-5 flex flex-col md:flex-row md:items-end md:justify-between gap-3" transition:fly={{ y: 10, duration: 260 }}>
  <div>
    <h2 class="font-display text-xl font-bold tracking-tight txt-1">{title}</h2>
    {#if subtitle}<p class="mt-0.5 text-[12.5px] txt-3">{subtitle}</p>{/if}
  </div>
  <div class="flex flex-wrap items-center gap-2.5">
    <slot />
  </div>
</div>
