<script>
  /** SVG circular progress ring for confidence scores. */
  export let value = 0;       // 0-100
  export let size = 132;
  export let stroke = 10;
  export let colorVar = 'emerald';
  export let label = 'CONFIDENCE';

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  $: pct = Math.max(0, Math.min(100, Number(value) || 0));
  $: offset = c * (1 - pct / 100);
</script>

<svg width={size} height={size} viewBox="0 0 {size} {size}" role="img" aria-label="{label}: {pct}%">
  <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="color-mix(in srgb, var(--text-3) 18%, transparent)" stroke-width={stroke} />
  <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={`var(--ac-${colorVar})`} stroke-width={stroke} stroke-linecap="round"
          stroke-dasharray={c} stroke-dashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style="transition: stroke-dashoffset 0.9s cubic-bezier(0.16,1,0.3,1); filter: drop-shadow(0 0 6px color-mix(in srgb, var(--ac-{colorVar}) 45%, transparent));" />
  <text x="50%" y="49%" text-anchor="middle" dominant-baseline="central"
        class="num" style={`fill: var(--ac-${colorVar}); font-size: ${size * 0.24}px;`}>{pct.toFixed(1)}<tspan style="font-size: {size * 0.13}px">%</tspan></text>
  <text x="50%" y="66%" text-anchor="middle" class="section-label" style="fill: var(--text-3); font-size: {size * 0.055}px">{label}</text>
</svg>
