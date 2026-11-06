<script>
  import { fade } from 'svelte/transition';
  import Icon from './Icon.svelte';

  export let title = 'Details';
  export let width = 'max-w-2xl';
  export let onClose = () => {};

  function key(e) { if (e.key === 'Escape') onClose(); }
</script>

<svelte:window on:keydown={key} />

<div class="fixed inset-0 z-[90] flex items-center justify-center p-4"
     style="background: color-mix(in srgb, var(--bg-0) 78%, transparent); backdrop-filter: blur(6px);"
     tabindex="-1"
     transition:fade={{ duration: 160 }}
     on:click|self={onClose}
     on:keydown={key}
     role="dialog" aria-modal="true">
  <div class="panel w-full {width} max-h-[88vh] flex flex-col" transition:fade={{ duration: 180 }}>
    <div class="panel-head flex items-center">
      <h3 class="panel-title"><span class="pt-dot"></span>{title}</h3>
      <button class="btn btn-icon btn-soft -mr-1" on:click={onClose} aria-label="Close">
        <Icon name="x" size={15} />
      </button>
    </div>
    <div class="overflow-y-auto p-4">
      <slot />
    </div>
  </div>
</div>
