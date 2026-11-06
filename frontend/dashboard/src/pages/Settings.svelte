<script>
  import PageHeader from '../components/PageHeader.svelte';
  import Panel from '../components/Panel.svelte';
  import Badge from '../components/Badge.svelte';
  import Icon from '../components/Icon.svelte';
  import { theme } from '../lib/theme.js';
  import { settings, DEFAULTS } from '../lib/settings.js';
  import { mode, backendInfo, wsStatus, pushToast } from '../lib/stores.js';
  import { retestConnection } from '../lib/live.js';

  let testing = false;

  function setField(key, ev, castNumber = false) {
    const raw = ev.target.type === 'checkbox' ? ev.target.checked : ev.target.value;
    const value = castNumber ? Number(raw) : raw;
    settings.update((o) => ({ ...o, [key]: value }));
  }
  function toggleSetting(key) {
    settings.update((o) => ({ ...o, [key]: !o[key] }));
  }

  async function testBackend() {
    testing = true;
    const r = await retestConnection();
    if (r.ok) pushToast('ok', 'Backend online', 'LIVE mode active â€” REST + WebSocket streams engaged.');
    else pushToast('medium', 'Backend unreachable', `${r.reason || 'No response'} â€” DEMO mode serving simulated data.`);
    testing = false;
  }

  function resetDefaults() {
    settings.set({ ...DEFAULTS });
    theme.set('dark');
    pushToast('info', 'Defaults restored', 'All settings reverted to their initial values.');
  }

  $: healthRow = $backendInfo ? {
    model: $backendInfo.model_loaded === true ? 'LOADED' : $backendInfo.model_loaded === false ? 'NOT LOADED' : 'â€”',
    db: $backendInfo.database || 'â€”',
    overall: $backendInfo.status || 'â€”'
  } : null;
</script>

<PageHeader subtitle="Preferences, backend connection, simulation tuning & system information">
  <button class="btn btn-soft btn-xs" on:click={resetDefaults}><Icon name="refresh-cw" size={12} /> Reset to defaults</button>
</PageHeader>

<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
  <!-- APPEARANCE -->
  <Panel title="Appearance" subtitle="Theme & ambient effects apply instantly across every page" accent="var(--ac-violet)">
    <div class="section-label mb-2">Color theme</div>
    <div class="grid grid-cols-2 gap-2.5">
      <button class={`flex cursor-pointer items-center gap-3 rounded-xl p-3.5 text-left transition-all ${$theme === 'dark' ? '' : 'opacity-70'}`}
              style={`border: 2px solid ${$theme === 'dark' ? 'var(--ac-cyan)' : 'transparent'}; background: #111a2c;`}
              on:click={() => theme.set('dark')} aria-pressed={$theme === 'dark'}>
        <span style="color: #dfe7f6"><Icon name="moon" size={18} /></span>
        <div>
          <div class="font-display text-[13px] font-bold" style="color: #dfe7f6">Dark</div>
          <div class="mono text-[9.5px]" style="color: #6d7f9f">Operations center</div>
        </div>
        {#if $theme === 'dark'}<span class="status-dot dot-cyan ml-auto"></span>{/if}
      </button>
      <button class={`flex cursor-pointer items-center gap-3 rounded-xl p-3.5 text-left transition-all ${$theme === 'light' ? '' : 'opacity-70'}`}
              style={`border: 2px solid ${$theme === 'light' ? 'var(--ac-cyan)' : 'transparent'}; background: #ffffff;`}
              on:click={() => theme.set('light')} aria-pressed={$theme === 'light'}>
        <span style="color: #0e1e33"><Icon name="sun" size={18} /></span>
        <div>
          <div class="font-display text-[13px] font-bold" style="color: #0e1e33">Light</div>
          <div class="mono text-[9.5px]" style="color: #66788f">Enterprise operations</div>
        </div>
        {#if $theme === 'light'}<span class="status-dot dot-cyan ml-auto"></span>{/if}
      </button>
    </div>

    <div class="mt-4 flex items-center justify-between rounded-xl px-3.5 py-3" style="background: var(--surface-2); border: 1px solid var(--border);">
      <div>
        <div class="font-display text-[12.5px] font-bold txt-1">Blueprint backdrop</div>
        <div class="text-[10.5px] txt-3">Faint schematic dot-matrix behind the app shell</div>
      </div>
      <button class={`switch ${$settings.ambient !== false ? 'on' : ''}`} on:click={() => toggleSetting('ambient')}
              role="switch" aria-checked={$settings.ambient !== false} aria-label="Toggle ambient background"></button>
    </div>
  </Panel>

  <!-- BACKEND CONNECTION -->
  <Panel title="Backend connection" subtitle="FastAPI REST + WebSocket endpoints" accent="var(--ac-emerald)">
    <div class="mb-3 flex flex-wrap items-center gap-2">
      <Badge sev={$mode === 'live' ? 'ok' : $mode === 'demo' ? 'medium' : 'info'} label={$mode === 'live' ? 'CONNECTED' : $mode === 'demo' ? 'DEMO MODE' : 'DETECTING'} />
      <span class="chip"><Icon name="activity" size={11} /> WS: {$wsStatus}</span>
      {#if $backendInfo}<span class="chip"><Icon name="database" size={11} /> DB: {healthRow.db}</span>{/if}
    </div>

    <div class="flex flex-col gap-2.5">
      <div>
        <div class="section-label mb-1.5">REST base URL (blank = same origin)</div>
        <input class="input" placeholder="http://localhost:8000" value={$settings.apiBase}
               on:input={(e) => setField('apiBase', e)} spellcheck="false" />
      </div>
      <div>
        <div class="section-label mb-1.5">WebSocket URL (blank = same origin /ws)</div>
        <input class="input" placeholder="ws://localhost:8000/ws" value={$settings.wsUrl}
               on:input={(e) => setField('wsUrl', e)} spellcheck="false" />
      </div>
      <button class="btn btn-primary" on:click={testBackend} disabled={testing}>
        {#if testing}<span class="spin inline-block h-3.5 w-3.5 rounded-full border-2" style="border-color: rgba(0,0,0,0.25); border-top-color: #04121a;"></span>
        {:else}<Icon name="power" size={13} />{/if}
        Test / reconnect backend
      </button>
      {#if $backendInfo}
        <div class="mono grid grid-cols-3 gap-2 text-[9.5px]">
          <div class="rounded-lg px-2.5 py-2" style="background: var(--surface-dim); border: 1px solid var(--border);">
            <div class="txt-3 uppercase">Health</div><div class="txt-1 font-bold">{healthRow.overall}</div>
          </div>
          <div class="rounded-lg px-2.5 py-2" style="background: var(--surface-dim); border: 1px solid var(--border);">
            <div class="txt-3 uppercase">Model</div><div class="txt-1 font-bold">{healthRow.model}</div>
          </div>
          <div class="rounded-lg px-2.5 py-2" style="background: var(--surface-dim); border: 1px solid var(--border);">
            <div class="txt-3 uppercase">Database</div><div class="txt-1 font-bold">{healthRow.db}</div>
          </div>
        </div>
      {/if}
      <p class="mono text-[9.5px] leading-relaxed txt-3">
        Initial connection is auto-detected on load. If the backend is unreachable, the dashboard operates in
        <span style="color: var(--ac-amber); font-weight: 700;">DEMO / SIMULATION</span> mode with synthetic data clearly labelled in the banner.
      </p>
    </div>
  </Panel>

  <!-- SIMULATION -->
  <Panel title="Simulation tuning" subtitle={$mode === 'demo' ? 'Applies immediately to the running DEMO feed' : 'Active only while in DEMO / SIMULATION mode'} accent="var(--ac-amber)">
    <div class="flex flex-col gap-4" class:opacity-70={$mode !== 'demo'}>
      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <span class="section-label">Stream pace â€” ms per event</span>
          <span class="num text-[13px]" style="color: var(--ac-amber)">{$settings.demoSpeed} ms</span>
        </div>
        <input type="range" min="400" max="6000" step="100" value={$settings.demoSpeed}
               on:input={(e) => setField('demoSpeed', e, true)}
               style="accent-color: var(--ac-amber); width: 100%;" />
        <div class="mono mt-1 flex justify-between text-[9px] txt-3"><span>400 (fast)</span><span>6000 (slow)</span></div>
      </div>
      <div>
        <div class="mb-1.5 flex items-center justify-between">
          <span class="section-label">Synthetic attack rate â€” % of events</span>
          <span class="num text-[13px]" style="color: var(--ac-amber)">{$settings.demoAttackRate}%</span>
        </div>
        <input type="range" min="0" max="60" step="1" value={$settings.demoAttackRate}
               on:input={(e) => setField('demoAttackRate', e, true)}
               style="accent-color: var(--ac-amber); width: 100%;" />
        <div class="mono mt-1 flex justify-between text-[9px] txt-3"><span>0% (quiet)</span><span>60% (flood)</span></div>
      </div>
      <p class="mono rounded-lg px-3 py-2 text-[9.5px] leading-relaxed"
         style="background: color-mix(in srgb, var(--ac-amber) 8%, transparent); border: 1px solid color-mix(in srgb, var(--ac-amber) 28%, transparent); color: var(--ac-amber);">
        âš  These parameters shape the SIMULATION engine only â€” they never alter the backend, the model, or live data.
      </p>
    </div>
  </Panel>

  <!-- NOTIFICATIONS -->
  <Panel title="Notifications" subtitle="Real-time toasts for streaming detections" accent="var(--ac-cyan)">
    <div class="flex flex-col gap-2">
      {#each [['toastCritical', 'Critical severities', 'Pulsing red toast on every CRITICAL detection'], ['toastHigh', 'High severities', 'Orange toast on HIGH detections'], ['toastMedium', 'Medium severities', 'Amber toast on MEDIUM detections â€” noisy in simulation']] as [key, label, desc] (key)}
        <div class="flex items-center justify-between rounded-xl px-3.5 py-3" style="background: var(--surface-2); border: 1px solid var(--border);">
          <div class="min-w-0">
            <div class="font-display text-[12.5px] font-bold txt-1">{label}</div>
            <div class="text-[10px] txt-3">{desc}</div>
          </div>
          <button class={`switch ${$settings[key] ? 'on' : ''}`} on:click={() => toggleSetting(key)}
                  role="switch" aria-checked={$settings[key]} aria-label={`Toggle ${label}`}></button>
        </div>
      {/each}
      <p class="mono text-[9.5px] txt-3">All detections always append to the topbar bell feed regardless of toast settings.</p>
    </div>
  </Panel>

  <!-- MITIGATION -->
  <Panel title="Mitigation endpoint" subtitle="Authorized blocking backend â€” required for IP blocking" accent="var(--ac-red)">
    <div class="flex flex-col gap-2.5">
      <div>
        <div class="section-label mb-1.5">Mitigation API URL</div>
        <input class="input" placeholder="https://firewall.example.internal/api/block" value={$settings.mitigationUrl}
               on:input={(e) => setField('mitigationUrl', e)} spellcheck="false" />
      </div>
      <div>
        <div class="section-label mb-1.5">Auth header value (X-Auth-Key)</div>
        <input class="input" type="password" placeholder="shared secret" value={$settings.mitigationKey}
               on:input={(e) => setField('mitigationKey', e)} spellcheck="false" />
      </div>
      <button class="btn btn-danger" on:click={() => pushToast($settings.mitigationUrl ? 'ok' : 'medium', $settings.mitigationUrl ? 'Mitigation endpoint configured' : 'No endpoint configured', $settings.mitigationUrl ? 'Block-IP actions on the Alerts page are now enabled.' : 'Alerts page IP blocking stays disabled until a URL is set.')}>
        {#if $settings.mitigationUrl}<Icon name="shield-check" size={13} />{:else}<Icon name="ban" size={13} />{/if}
        {$settings.mitigationUrl ? 'Enable IP blocking' : 'Keep IP blocking disabled'}
      </button>
      <p class="mono rounded-lg px-3 py-2 text-[9.5px] leading-relaxed"
         style="background: color-mix(in srgb, var(--ac-red) 8%, transparent); border: 1px solid color-mix(in srgb, var(--ac-red) 30%, transparent); color: var(--text-2);">
        <b style="color: var(--ac-red);">Safety gate:</b> block-IP actions stay disabled until an authorized mitigation backend URL is configured
        here. Payload sent: <span class="txt-1">{`{ alert_id, station_id, source_ip }`}</span>
      </p>
    </div>
  </Panel>

  <!-- ABOUT -->
  <Panel title="About this system" subtitle="EV Shield AI â€” Transformer-based EV charging cyberattack detection" accent="var(--ac-blue)">
    <div class="mono flex flex-col gap-2 text-[10.5px]">
      <div class="rounded-xl p-3.5" style="background: var(--surface-dim); border: 1px solid var(--border);">
        <div class="section-label mb-2">Stack</div>
        <div class="grid grid-cols-2 gap-x-4 gap-y-1 txt-2">
          <span>UI layer</span><b class="txt-1">Svelte 5 Â· Vite 6 Â· Tailwind 4</b>
          <span>Charts</span><b class="txt-1">Chart.js 4 (theme-aware)</b>
          <span>Backend</span><b class="txt-1">FastAPI + PyTorch Transformer</b>
          <span>Detection classes</span><b class="txt-1">4 attack types (backend)</b>
          <span>Version</span><b class="txt-1">1.0.0 Â· dashboard build</b>
        </div>
      </div>
      <div class="rounded-xl p-3.5" style="background: color-mix(in srgb, var(--ac-cyan) 6%, transparent); border: 1px solid color-mix(in srgb, var(--ac-cyan) 26%, transparent);">
        <div class="section-label mb-1.5">Honesty policy</div>
        <p class="leading-relaxed txt-2">
          Confidence scores shown are prediction strengths, not model accuracy. In DEMO mode every value on screen is synthetic;
          blocked-connection counts and source-IP attribution render as â€œâ€”â€ in live mode unless a mitigation backend provides them.
          Model comparisons never invent baseline (SVM/LSTM/CNN) numbers â€” unbenchmarked rows are explicitly marked.
        </p>
      </div>
      {#if $backendInfo?.evaluation_disclosure}
        <div class="rounded-xl p-3.5" style="background: var(--surface-dim); border: 1px solid var(--border);">
          <div class="section-label mb-1.5">Backend evaluation disclosure</div>
          <p class="txt-2">{$backendInfo.evaluation_disclosure}</p>
        </div>
      {/if}
    </div>
  </Panel>
</div>
