<script>
  import { NAV_GROUPS, NAV_ITEMS, route, navigate } from '../lib/router.js';
  import { mode, wsStatus } from '../lib/stores.js';
  import Icon from './Icon.svelte';
  import { fade } from 'svelte/transition';

  export let collapsed = false;
  export let mobileOpen = false;
  export let onToggle = () => {};
  export let onCloseMobile = () => {};
</script>

{#if mobileOpen}
  <div class="fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-[3px] lg:hidden"
       transition:fade={{ duration: 140 }} on:click={onCloseMobile} aria-hidden="true"></div>
{/if}

<aside class={`fixed inset-y-0 left-0 z-[75] flex flex-col border-r transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[248px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
       style="background: var(--bg-1); border-color: var(--border);">

  <!-- Brand -->
  <div class="flex h-16 flex-none items-center gap-3 border-b px-4" style="border-color: var(--border);">
    <button class="flex items-center gap-3" on:click={() => navigate('overview')} aria-label="EV Shield AI home">
      <span class="flex h-8 w-8 flex-none items-center justify-center rounded-lg"
            style="background: var(--ac-cyan); color: #fff;">
        <Icon name="zap" size={17} stroke={2.2} />
      </span>
      {#if !collapsed}
        <span class="min-w-0">
          <span class="block whitespace-nowrap font-display text-[14.5px] font-bold leading-[1.15] tracking-[-0.02em] txt-1">EV Shield <span style="color: var(--ac-cyan)">AI</span></span>
          <span class="mt-0.5 block whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-[0.16em] txt-3">EV Grid Defense</span>
        </span>
      {/if}
    </button>
  </div>

  <!-- Nav -->
  <nav class="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4" aria-label="Main navigation">
    {#each NAV_GROUPS as group}
      <div class="mb-4">
        {#if !collapsed}
          <div class="px-3 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] txt-4">{group.label}</div>
        {:else}
          <div class="mx-auto mb-2 mt-1 w-6 border-b" style="border-color: var(--border);"></div>
        {/if}
        <div class="flex flex-col gap-0.5">
          {#each group.items as item (item.id)}
            {@const active = $route === item.id}
            <button
              class={`group relative flex items-center ${collapsed ? 'justify-center' : 'gap-3'} h-[38px] rounded-lg px-3 text-left transition-colors duration-150 overflow-hidden`}
              on:click={() => navigate(item.id)}
              aria-current={active ? 'page' : undefined}
              title={collapsed ? item.label : ''}
            >
              {#if active}
                <span class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full"
                      style="background: var(--ac-cyan);"></span>
              {/if}
              <span class={`flex h-7 w-7 flex-none items-center justify-center rounded-md transition-colors duration-150 ${active ? '' : 'group-hover:bg-[var(--surface-2)]'}`}
                    style={active ? 'color: var(--ac-cyan);' : 'color: var(--text-2)'}>
                <Icon name={item.icon} size={17} />
              </span>
              {#if !collapsed}
                <span class={`truncate text-[13px] font-medium ${active ? 'txt-1' : 'txt-2 group-hover:txt-1'}`}>{item.label}</span>
                {#if active}
                  <span class="ml-auto font-mono text-[9px] font-semibold uppercase tracking-[0.12em]" style="color: var(--ac-cyan)">View</span>
                {/if}
              {/if}
            </button>
          {/each}
        </div>
      </div>
    {/each}
  </nav>

  <!-- Footer status -->
  <div class="flex-none border-t px-3 py-3" style="border-color: var(--border);">
    {#if !collapsed}
      <div class="flex items-center gap-2.5 rounded-lg px-2.5 py-2"
           style="background: var(--surface-2); border: 1px solid var(--border);">
        <span class={`status-dot ${$mode === 'demo' ? 'dot-amber' : $mode === 'live' ? 'dot-emerald' : 'dot-slate'}`}></span>
        <div class="min-w-0 leading-tight">
          <div class="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]"
               style={`color: ${$mode === 'demo' ? 'var(--ac-amber)' : $mode === 'live' ? 'var(--ac-emerald)' : 'var(--text-3)'}`}>
            {$mode === 'demo' ? 'Demo · Simulated' : $mode === 'live' ? 'Live · Backend' : 'Connecting'}
          </div>
          <div class="font-mono text-[9px] txt-3">
            {$mode === 'demo' ? 'synthetic telemetry feed' : $wsStatus === 'open' ? 'WebSocket stream open' : 'REST polling'}
          </div>
        </div>
      </div>
    {:else}
      <span class="status-dot mx-auto block {$mode === 'demo' ? 'dot-amber' : $mode === 'live' ? 'dot-emerald' : 'dot-slate'}"></span>
    {/if}
  </div>

  <!-- Collapse toggle (desktop) -->
  <button class="hidden lg:flex absolute -right-3 top-[74px] h-6 w-6 items-center justify-center rounded-full border transition-colors"
          style="background: var(--surface-solid); border-color: var(--border-strong); color: var(--text-2);"
          on:click={onToggle} aria-label="Toggle sidebar">
    <Icon name="chevrons-left" size={13} />
  </button>
</aside>

<style>
  aside { transition-property: width, transform; }
  @media (max-width: 1023px) {
    aside { width: 248px !important; }
  }
</style>
