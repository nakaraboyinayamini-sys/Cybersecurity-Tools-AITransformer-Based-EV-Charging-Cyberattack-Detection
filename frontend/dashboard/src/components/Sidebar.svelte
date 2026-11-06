<script>
  import { NAV_GROUPS, NAV_ITEMS, route, navigate } from '../lib/router.js';
  import { mode, backendInfo, wsStatus } from '../lib/stores.js';
  import Icon from './Icon.svelte';
  import { fly } from 'svelte/transition';

  export let collapsed = false;
  export let mobileOpen = false;
  export let onToggle = () => {};
  export let onCloseMobile = () => {};
</script>

{#if mobileOpen}
  <div class="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm lg:hidden"
       transition:fade={{ duration: 150 }} on:click={onCloseMobile} aria-hidden="true"></div>
{/if}

<aside class={`fixed inset-y-0 left-0 z-[75] flex flex-col border-r transition-all duration-300 ${collapsed ? 'w-[68px]' : 'w-[248px]'} ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
       style="background: color-mix(in srgb, var(--bg-1) 88%, transparent); border-color: var(--border); backdrop-filter: blur(16px);">

  <!-- Brand -->
  <div class="flex h-[64px] flex-none items-center gap-3 border-b px-4" style="border-color: var(--border);">
    <button class="flex items-center gap-3" on:click={() => navigate('overview')} aria-label="EV Shield AI home">
      <span class="relative flex h-9 w-9 flex-none items-center justify-center rounded-xl"
            style="background: linear-gradient(135deg, var(--ac-cyan), var(--ac-blue) 70%, var(--ac-violet)); box-shadow: 0 0 22px color-mix(in srgb, var(--ac-cyan) 40%, transparent);">
        <Icon name="zap" size={18} stroke={2.4} />
        <span class="absolute inset-0 rounded-xl ring-1 ring-white/25"></span>
      </span>
      {#if !collapsed}
        <span class="min-w-0">
          <span class="font-display block whitespace-nowrap text-[15px] font-bold leading-tight tracking-tight txt-1">EV SHIELD <span style="color: var(--ac-cyan)">AI</span></span>
          <span class="block whitespace-nowrap font-mono text-[9px] font-semibold uppercase tracking-[0.18em] txt-3">Charging Cyber Defense</span>
        </span>
      {/if}
    </button>
  </div>

  <!-- Nav -->
  <nav class="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-4">
    {#each NAV_GROUPS as group}
      <div class="mb-4">
        {#if !collapsed}
          <div class="section-label mb-1.5 px-2.5">{group.label}</div>
        {:else}
          <div class="mx-auto mb-2 mt-1 w-6 border-b" style="border-color: var(--border);"></div>
        {/if}
        <div class="flex flex-col gap-0.5">
          {#each group.items as item (item.id)}
            <button
              class={`group relative flex items-center ${collapsed ? 'justify-center' : 'gap-3'} h-[38px] rounded-[10px] px-2.5 mx-1 text-left transition-all duration-200 overflow-hidden`}
              class:active={$route === item.id}
              on:click={() => navigate(item.id)}
              aria-current={$route === item.id ? 'page' : undefined}
              title={collapsed ? item.label : ''}
            >
              {#if $route === item.id}
                <span class="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full"
                      style="background: var(--ac-cyan); box-shadow: 0 0 10px var(--ac-cyan);"></span>
              {/if}
              <span class={`flex h-8 w-8 flex-none items-center justify-center rounded-lg transition-colors ${$route === item.id ? '' : 'group-hover:bg-white/5'}`}
                    style={$route === item.id ? `background: color-mix(in srgb, var(--ac-cyan) 16%, transparent); color: var(--ac-cyan);` : 'color: var(--text-3)'}>
                <Icon name={item.icon} size={17} />
              </span>
              {#if !collapsed}
                <span class={`truncate font-display text-[13px] font-medium ${$route === item.id ? 'txt-1' : 'txt-2'} group-hover:txt-1`} style={$route === item.id ? 'color: var(--text-1)' : ''}>{item.label}</span>
                {#if $route === item.id}
                  <span class="stream-caret ml-auto mono text-[9px]" style="color: var(--ac-cyan)">▍</span>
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
      <div class="mb-2 flex items-center gap-2.5 rounded-lg px-2 py-2" style="background: var(--surface-2); border: 1px solid var(--border);">
        <span class="status-dot {$mode === 'demo' ? 'dot-amber' : $mode === 'live' ? 'dot-emerald' : 'dot-slate'}">
          {#if $mode === 'live'}<span class="ping-ring text-emerald-400"></span>{/if}
        </span>
        <div class="min-w-0 leading-tight">
          <div class="mono font-bold text-[10px] tracking-wider" style={`color: ${$mode === 'demo' ? 'var(--ac-amber)' : 'var(--ac-emerald)'}`}>
            {$mode === 'demo' ? 'DEMO / SIMULATION' : $mode === 'live' ? 'LIVE — BACKEND' : 'CONNECTING…'}
          </div>
          <div class="mono text-[9px] txt-3">
            {$mode === 'demo' ? 'simulated data feed' : $wsStatus === 'open' ? 'WS stream open' : 'REST polling'}
          </div>
        </div>
      </div>
      <div class="flex items-center gap-2.5 px-1">
        <Icon name="brain-circuit" size={14} />
        <div class="mono text-[9.5px] txt-3 uppercase tracking-wider">
          {#if $mode === 'demo'}Simulated classifier{:else if $backendInfo?.model_loaded !== false}Transformer: online{:else}Model: offline{/if}
        </div>
      </div>
    {:else}
      <span class="status-dot mx-auto block {$mode === 'demo' ? 'dot-amber' : $mode === 'live' ? 'dot-emerald' : 'dot-slate'}"></span>
    {/if}
  </div>

  <!-- Collapse toggle (desktop) -->
  <button class="hidden lg:flex absolute -right-3 top-[78px] h-6 w-6 items-center justify-center rounded-full border transition-all"
          style="background: var(--surface-solid); border-color: var(--border-strong); color: var(--text-2);"
          on:click={onToggle} aria-label="Toggle sidebar">
    <Icon name="chevrons-left" size={13} />
  </button>
</aside>

<style>
  button.active {
    background: color-mix(in srgb, var(--ac-cyan) 9%, transparent);
  }
  aside { transition-property: width, transform; }
  @media (max-width: 1023px) {
    aside { width: 248px !important; }
  }
</style>
