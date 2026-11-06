<script>
  import Icon from './Icon.svelte';
  import { theme, toggleTheme } from '../lib/theme.js';
  import { NAV_ITEMS, PAGE_TITLES, route, navigate } from '../lib/router.js';
  import { mode, notifications, markAllNotificationsRead, markNotification, unreadCount, pushToast } from '../lib/stores.js';
  import { retestConnection, resultsFor } from '../lib/live.js';

  export let onOpenMobile = () => {};

  /* -------- global search -------- */
  let searchEl;
  let query = '';
  let searchOpen = false;

  function onKey(e) {
    if (e.key === 'k' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      searchEl?.focus();
    }
  }

  function pickResult(r) {
    if (r.kind === 'station') navigate('stations');
    else if (r.kind === 'alert') navigate('alerts');
    else navigate(r.id);
    searchOpen = false;
    query = '';
  }

  /* -------- notifications -------- */
  let bellOpen = false;

  async function retest() {
    const r = await retestConnection();
    pushToast(r.ok ? 'ok' : 'medium', r.ok ? 'Backend online' : 'Backend unreachable',
      r.ok ? 'Switched to LIVE backend data.' : (r.reason || 'DEMO mode active with simulated data.'));
  }

  function import_(sev) { return sev; }

  $: results = searchOpen && query.trim() ? resultsFor(query) : [];
  $: modeMeta = $mode === 'demo' ? { label: 'DEMO', color: 'var(--ac-amber)' }
    : $mode === 'live' ? { label: 'LIVE', color: 'var(--ac-emerald)' }
    : { label: '…', color: 'var(--text-3)' };
</script>

<svelte:window on:keydown={onKey} />

<header class="sticky top-0 z-[60] flex h-[64px] flex-none items-center gap-3 border-b px-4 md:px-6"
        style="background: color-mix(in srgb, var(--bg-1) 82%, transparent); border-color: var(--border); backdrop-filter: blur(18px);">

  <!-- mobile menu -->
  <button class="btn btn-icon btn-soft lg:hidden" on:click={onOpenMobile} aria-label="Open menu">
    <Icon name="menu" size={16} />
  </button>

  <!-- page title -->
  <div class="hidden min-w-0 md:block">
    <div class="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] txt-3">
      <span>EV Shield AI</span><span>/</span><span style="color: var(--ac-cyan)">{NAV_ITEMS.find((i) => i.id === $route)?.label || $route}</span>
    </div>
    <div class="font-display truncate text-[15px] font-bold txt-1 leading-tight">{PAGE_TITLES[$route]?.[0]}</div>
  </div>

  <!-- search -->
  <div class="relative ml-auto w-40 sm:w-64 lg:w-[340px]">
    <div class="relative">
      <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 txt-3"><Icon name="search" size={14} /></span>
      <input class="input pl-9 pr-14" placeholder="Search pages, stations, alerts…" bind:value={query}
             bind:this={searchEl}
             on:focus={() => (searchOpen = true)}
             on:input={() => (searchOpen = true)}
             on:keydown={(e) => { if (e.key === 'Enter') { const r = results[0]; if (r) pickResult(r); } if (e.key === 'Escape') { searchOpen = false; e.target.blur(); } }} />
      <span class="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border px-1.5 py-0.5 font-mono text-[9px] txt-3" style="border-color: var(--border-strong);">Ctrl K</span>
    </div>
    {#if searchOpen && query.trim()}
      <div class="dropdown absolute left-0 top-[calc(100%+6px)] w-[min(420px,88vw)] p-1.5">
        {#each results as r}
          <button class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/5"
                  on:click={() => pickResult(r)}>
            <span class="flex h-7 w-7 flex-none items-center justify-center rounded-md" style="background: var(--surface-dim); color: var(--ac-cyan);">
              <Icon name={r.icon} size={13} />
            </span>
            <span class="min-w-0">
              <span class="mono block truncate text-[11.5px] font-bold txt-1">{r.title}</span>
              <span class="block truncate font-mono text-[9.5px] uppercase txt-3">{r.kind} · {r.sub}</span>
            </span>
          </button>
        {:else}
          <div class="px-3 py-2.5 font-mono text-[11px] txt-3">No matches for “{query}”.</div>
        {/each}
      </div>
    {/if}
  </div>

  <!-- live status chip -->
  <button class="hidden sm:inline-flex" on:click={retest} title="Retest backend connection">
    <span class="badge" style={`background: color-mix(in srgb, ${modeMeta.color} 10%, transparent); color: ${modeMeta.color}; border-color: color-mix(in srgb, ${modeMeta.color} 40%, transparent);`}>
      <span class={`status-dot ${$mode === 'demo' ? 'dot-amber' : $mode === 'live' ? 'dot-emerald' : 'dot-slate'}`} style="width:7px;height:7px;"></span>
      {modeMeta.label}
      <Icon name="refresh-cw" size={10} />
    </span>
  </button>

  <!-- notifications -->
  <div class="relative">
    <button class="btn btn-icon btn-soft relative" on:click={() => (bellOpen = !bellOpen)} aria-label="Notifications">
      <Icon name="bell" size={16} />
      {#if $unreadCount > 0}
        <span class="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold text-black"
              style="background: var(--ac-red); box-shadow: 0 0 10px color-mix(in srgb, var(--ac-red) 60%, transparent);">{$unreadCount}</span>
      {/if}
    </button>
    {#if bellOpen}
      <div class="dropdown absolute right-0 top-[calc(100%+8px)] w-[min(400px,92vw)]">
        <div class="flex items-center justify-between border-b px-4 py-2.5" style="border-color: var(--border);">
          <span class="font-display text-[13px] font-bold txt-1">Alert Feed</span>
          <button class="link-cyan mono text-[10px] uppercase" on:click={markAllNotificationsRead}>Mark all read</button>
        </div>
        <div class="max-h-[340px] overflow-y-auto p-1.5">
          {#each $notifications.slice(0, 12) as n (n.id)}
            <button class="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-white/5"
                    on:click={() => { markNotification(n.id); bellOpen = false; }}>
              <span class="status-dot mt-1.5 {n.sev === 'critical' ? 'dot-red' : 'dot-amber'}"></span>
              <span class="min-w-0 flex-1">
                <span class="mono block truncate text-[11.5px] font-bold {n.read ? 'txt-3' : 'txt-1'}">{n.title}</span>
                <span class="block truncate text-[10.5px] txt-3">{n.msg}</span>
              </span>
              <span class="mono flex-none text-[9px] txt-3">new</span>
            </button>
          {:else}
            <div class="px-4 py-6 text-center font-mono text-[11px] txt-3">No notifications yet — quiet network.</div>
          {/each}
        </div>
      </div>
    {/if}
  </div>

  <!-- theme toggle -->
  <button class="btn btn-icon btn-soft relative overflow-hidden" on:click={toggleTheme} aria-label="Toggle dark / light theme">
    {#if $theme === 'dark'}
      <Icon name="sun" size={16} />
    {:else}
      <Icon name="moon" size={16} />
    {/if}
  </button>

  <!-- user -->
  <div class="hidden md:block">
    <div class="flex items-center gap-2 rounded-xl border px-2 py-1.5 transition-colors hover:bg-white/5"
            style="border-color: var(--border);" title="SOC analyst session (prototype)">
      <span class="flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[11px] font-bold"
            style="background: linear-gradient(135deg, var(--ac-cyan), var(--ac-violet)); color: #04121a;">SA</span>
      <span class="hidden xl:block">
        <span class="block font-display text-[12px] font-bold leading-none txt-1">SOC Analyst</span>
        <span class="block font-mono text-[9px] uppercase tracking-wider txt-3">operator · l1</span>
      </span>
    </div>
  </div>
</header>

<style>
  button, input { font-family: inherit; }
</style>
