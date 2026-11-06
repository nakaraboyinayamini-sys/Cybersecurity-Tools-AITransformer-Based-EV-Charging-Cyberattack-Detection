<script>
  /** Glass panel with optional header/eyebrow accent line. */
  export let title = '';
  export let subtitle = '';
  export let accent = '';            // css color or var(); '' = neutral
  export let hover = false;
  export let eye = false;            // animated top sweep line
  export let bodyPad = true;

  $: className = $$props.class || '';
</script>

<div
  class="panel {className}"
  class:panel-hover={hover}
  class:panel-accent={eye}
  style={accent ? `--pc:${accent}` : ''}
>
  {#if title}
    <div class="panel-head">
      <div class="min-w-0">
        <h3 class="panel-title">
          {#if accent}<span class="pt-dot"></span>{/if}
          <span class="truncate">{title}</span>
        </h3>
        {#if subtitle}<p class="panel-sub mb-3">{subtitle}</p>{/if}
      </div>
      <slot name="right" />
    </div>
  {/if}
  <div class={bodyPad ? 'panel-body' : ''}>
    <slot />
  </div>
</div>
