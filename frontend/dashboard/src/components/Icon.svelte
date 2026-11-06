<script>
  import { ICONS } from '../lib/icons.js';

  export let name = 'zap';
  export let size = 16;
  export let stroke = 2;
</script>

<svg
  xmlns="http://www.w3.org/2000/svg"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width={stroke}
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  {@html ICONS[name] || ICONS.zap}
</svg>
