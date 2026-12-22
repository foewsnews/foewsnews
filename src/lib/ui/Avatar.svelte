<script lang="ts">
  import Photo from './Photo.svelte'
  import type { Art } from '../art'
  let { art, size = 26 }: { art: Art; size?: number } = $props()
</script>

<span class="avatar" style:width={size + 'px'} style:height={size + 'px'}
  ><Photo {art} size={size > 72 ? 480 : 128} /></span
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
