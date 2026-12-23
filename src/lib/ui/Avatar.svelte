<script lang="ts">
  import Photo from './Photo.svelte'
  import type { Art } from '../art'
  let { art, size = 26 }: { art: Art; size?: number | 'person' } = $props()
  const diameter = $derived(size === 'person' ? 'var(--person-size)' : size + 'px')
</script>

<span class="avatar" style:width={diameter} style:height={diameter}
  ><Photo {art} size={size !== 'person' && size > 72 ? 480 : 128} /></span
>

<style>
  .avatar {
    position: relative;
    display: inline-block;
    flex: none;
    border-radius: 50%;
    overflow: hidden;
    box-shadow: 0 0 0 1px #ffffff38;
    vertical-align: middle;
  }
</style>
