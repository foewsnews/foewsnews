<script lang="ts">
  let {
    direction = 'right',
    size = 18
  }: { direction?: 'right' | 'left' | 'up' | 'down'; size?: number } = $props()
  const turns = { right: 0, left: 180, up: -90, down: 90 }
</script>

<svg
  aria-hidden="true"
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  style:transform={'rotate(' + turns[direction] + 'deg)'}
  ><path
    d="m9 6 6 6-6 6"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
  /></svg
>

<style>
  svg {
    transition: transform 0.23s var(--ease);
    flex: none;
  }
</style>
