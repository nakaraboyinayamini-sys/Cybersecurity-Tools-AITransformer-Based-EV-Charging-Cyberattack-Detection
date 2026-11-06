<script>
  import { onMount } from 'svelte';
  import Chart from 'chart.js/auto';

  export let type = 'line';
  export let data;
  export let options = {};
  export let height = 260;
  export let stream = false;

  let el;
  let chart;

  onMount(() => {
    chart = new Chart(el, { type, data, options });
    return () => { if (chart) { chart.destroy(); chart = null; } };
  });

  $: if (chart && data) {
    chart.data = data;
    chart.options = options;
    chart.update(stream ? 'none' : undefined);
  }
</script>

<div style="height:{height}px; position:relative; width:100%">
  <canvas bind:this={el} aria-label="chart"></canvas>
</div>
