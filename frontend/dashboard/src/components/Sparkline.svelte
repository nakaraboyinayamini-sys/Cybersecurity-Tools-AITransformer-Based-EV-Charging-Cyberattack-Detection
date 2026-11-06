<script>
  import { onMount } from 'svelte';
  import Chart from 'chart.js/auto';

  /** Miniature trend line for KPI cards (no axes, no tooltip). */
  export let data = [];
  export let colorVar = 'cyan';
  export let width = 92;
  export let height = 30;

  let el;
  let chart;

  // resolves a CSS custom property (--ac-*) into a concrete canvas color
  function resolve(varName) {
    return getComputedStyle(document.documentElement).getPropertyValue(varName).trim() || '#22d3ee';
  }

  onMount(() => {
    if (el) { el.style.width = width + 'px'; el.style.height = height + 'px'; }
    return () => { if (chart) { chart.destroy(); chart = null; } };
  });

  $: if (el && data && data.length > 1 && !chart) {
    const c = resolve(`--ac-${colorVar}`);
    chart = new Chart(el, {
      type: 'line',
      data: { labels: data.map((_, i) => i), datasets: [{
        data, borderColor: c, borderWidth: 1.6, pointRadius: 0, fill: false, tension: 0.5
      }] },
      options: {
        responsive: false,
        maintainAspectRatio: false,
        animation: { duration: 400 },
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: { x: { display: false }, y: { display: false } }
      }
    });
  }

  $: if (chart && data) {
    chart.data.datasets[0].data = data;
    chart.data.datasets[0].borderColor = resolve(`--ac-${colorVar}`);
    chart.update('none');
  }
</script>

<canvas bind:this={el} aria-hidden="true"></canvas>
