<script lang="ts">
  import { artPath, type Art } from '../art'
  let {
    art,
    size,
    priority = false,
    position = 'center'
  }: { art: Art; size?: 128 | 480; priority?: boolean; position?: string } = $props()
</script>

<span class="photo" aria-hidden="true">
  {#key art}
    <img
      class="shot"
      src={artPath(art, size)}
      alt=""
      style:object-position={position}
      loading={priority ? 'eager' : 'lazy'}
      fetchpriority={priority ? 'high' : 'auto'}
      decoding="async"
      onerror={(e) => e.currentTarget.setAttribute('hidden', '')}
    />
  {/key}
</span>

<style>
  .photo {
    position: absolute;
    inset: 0;
    display: block;
    overflow: hidden;
    background: var(--fallback);
    pointer-events: none;
  }
  .shot {
    height: 100%;
    width: 100%;
    object-fit: cover;
    transition: transform var(--photo-motion);
    transform: scale(var(--zoom, 1));
  }
</style>
