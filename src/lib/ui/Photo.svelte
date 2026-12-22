<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { artPath, type Art } from '../art'
  let {
    art,
    size,
    priority = false,
    crossfade = false,
    position = 'center'
  }: {
    art: Art
    size?: 128 | 480
    priority?: boolean
    position?: string
    crossfade?: boolean
  } = $props()

  let previous = $state('')
  function loaded(image: Element) {
    if (!(image instanceof HTMLImageElement) || !image.isConnected) return
    const src = image.currentSrc
    if (previous && previous !== src && !prefersReducedMotion.current) {
      const transition = image.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 230,
        easing: 'ease-out'
      })
      transition.onfinish = () => {
        if (image.isConnected) previous = src
      }
    } else previous = src
  }
</script>

<span
  class="photo"
  aria-hidden="true"
  style:background-image={previous ? 'url("' + previous + '")' : undefined}
>
  {#key art}
    <img
      class="shot"
      src={artPath(art, size)}
      alt=""
      style:object-position={position}
      loading={priority ? 'eager' : 'lazy'}
      fetchpriority={priority ? 'high' : 'auto'}
      decoding="async"
      onload={crossfade ? (e) => loaded(e.currentTarget) : undefined}
      onerror={(e) => {
        e.currentTarget.setAttribute('hidden', '')
        previous = ''
      }}
    />
  {/key}
</span>

<style>
  .photo {
    position: absolute;
    inset: 0;
    display: block;
    overflow: hidden;
    background: var(--fallback) center / cover;
    pointer-events: none;
  }
  .shot {
    height: 100%;
    width: 100%;
    object-fit: cover;
    transition: transform 0.6s var(--ease);
    transform: scale(var(--zoom, 1));
  }
</style>
