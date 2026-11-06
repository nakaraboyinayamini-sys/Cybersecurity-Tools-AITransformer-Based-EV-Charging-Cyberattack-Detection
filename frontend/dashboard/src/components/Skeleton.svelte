<script>
  export let variant = 'card'; // card | chart | text | row
  export let count = 1;
</script>

<div class="stagger">
  {#each Array(count) as _, i}
    <div class="skeleton {variant === 'card' ? 'h-[92px] rounded-xl' : variant === 'chart' ? 'h-[240px] rounded-xl' : variant === 'text' ? 'h-3 rounded' : 'h-10 rounded-lg'}"></div>
  {/each}
</div>
