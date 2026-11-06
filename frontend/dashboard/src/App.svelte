<script>
  import { onMount } from 'svelte';
  import Sidebar from './components/Sidebar.svelte';
  import Topbar from './components/Topbar.svelte';
  import Toasts from './components/Toasts.svelte';
  import { route, navigate } from './lib/router.js';
  import { mode } from './lib/stores.js';
  import { init } from './lib/live.js';

  import Overview from './pages/Overview.svelte';
  import NetworkMonitoring from './pages/NetworkMonitoring.svelte';
  import ThreatDetection from './pages/ThreatDetection.svelte';
  import Stations from './pages/Stations.svelte';
  import Alerts from './pages/Alerts.svelte';
  import ModelAnalytics from './pages/ModelAnalytics.svelte';
  import AttackHistory from './pages/AttackHistory.svelte';
  import Reports from './pages/Reports.svelte';
  import Settings from './pages/Settings.svelte';

  let collapsed = false;                 // desktop sidebar collapsed state
  let mobileOpen = false;                // mobile drawer state

  onMount(() => {
    init();
    return () => {};
  });
</script>

<!-- Ambient backdrop -->
<div class="ambient" aria-hidden="true">
  <div class="ambient-grid"></div>
  <div class="ambient-trace"></div>
</div>

<div class="relative z-10 flex min-h-screen">
  <Sidebar
    {collapsed}
    {mobileOpen}
    onToggle={() => (collapsed = !collapsed)}
    onCloseMobile={() => (mobileOpen = false)}
  />

  <div class={`flex min-w-0 flex-1 flex-col transition-all duration-300 ${collapsed ? 'lg:pl-[68px]' : 'lg:pl-[248px]'}`}>
    <Topbar {collapsed} onOpenMobile={() => (mobileOpen = true)} />

    <!-- Demo / simulation honesty banner -->
    {#if $mode === 'demo'}
      <div class="mode-banner">
        <span class="badge sev-medium">DEMO / SIMULATION</span>
        <span>Backend not connected â€” all traffic, predictions and metrics shown are <b>synthetic</b> and must not be treated as live network data.</span>
      </div>
    {:else if $mode === 'connecting'}
      <div class="mode-banner" style="background: color-mix(in srgb, var(--ac-cyan) 8%, transparent); border-color: color-mix(in srgb, var(--ac-cyan) 24%, transparent); color: var(--ac-cyan);">
        <svg width="12" height="12" viewBox="0 0 24 24" class="spin"><circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="3" fill="none" stroke-dasharray="42 12" /></svg>
        <span>Detecting FastAPI backendâ€¦</span>
      </div>
    {/if}

    <main class="min-w-0 flex-1 px-4 py-5 md:px-7 md:py-6">
      {#key $route}
        <div class="animate-page">
          {#if $route === 'overview'}<Overview />
          {:else if $route === 'network'}<NetworkMonitoring />
          {:else if $route === 'threats'}<ThreatDetection />
          {:else if $route === 'stations'}<Stations />
          {:else if $route === 'alerts'}<Alerts />
          {:else if $route === 'model'}<ModelAnalytics />
          {:else if $route === 'history'}<AttackHistory />
          {:else if $route === 'reports'}<Reports />
          {:else if $route === 'settings'}<Settings />
          {:else}<Overview />{/if}
        </div>
      {/key}
    </main>

    <footer class="flex flex-col items-center gap-1 border-t px-6 py-4 md:flex-row md:justify-between"
            style="border-color: var(--border);">
      <span class="mono text-[10px] uppercase tracking-wider txt-3">
        EV Shield AI Â· Transformer-based EV charging cyberattack detection Â· Academic prototype
      </span>
      <span class="mono text-[10px] txt-3">
        Powered by FastAPI Â· PyTorch Â· Svelte
      </span>
    </footer>
  </div>
</div>

<Toasts />

<style>
  .animate-page {
    animation: pageIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  @keyframes pageIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }
</style>
