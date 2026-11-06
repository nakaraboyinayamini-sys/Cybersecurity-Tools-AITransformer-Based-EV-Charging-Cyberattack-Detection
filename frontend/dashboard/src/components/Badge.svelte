<script>
  /** Severity / status badge. */
  export let sev = 'low';      // critical | high | medium | low | ok | info | violet
  export let label = '';
  export let pulse = false;
</script>

<span class="badge" class:sev-critical={sev === 'critical' || pulse}
      class:sev-high={sev === 'high'} class:sev-medium={sev === 'medium'}
      class:sev-low={sev === 'low'} class:sev-ok={sev === 'ok' || sev === 'normal'}
      class:sev-info={sev === 'info'} class:sev-violet={sev === 'violet'}>
  {label}
</span>
