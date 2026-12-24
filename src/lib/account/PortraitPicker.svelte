<script lang="ts">
  import { onDestroy } from 'svelte'
  import { artwork, cycle, type Art } from '../art'
  import Photo from '../ui/Photo.svelte'
  import Chevron from '../ui/Chevron.svelte'

  let {
    value,
    change,
    disabled = false
  }: {
    value: Art
    change?: (next: Art) => void
    disabled?: boolean
  } = $props()
  let flashed = $state(false)
  let timer: ReturnType<typeof setTimeout>
  const index = $derived(artwork.indexOf(value))

  function rotate(direction: -1 | 1) {
    if (!change || disabled) return
    flashed = true
    clearTimeout(timer)
    timer = setTimeout(() => (flashed = false), 670)
    change(cycle(artwork, index + direction))
  }

  onDestroy(() => clearTimeout(timer))
</script>

<div class="portrait" class:flashed>
  {#key value}
    <div class="image"><Photo art={value} size={480} priority /></div>
  {/key}
  {#if change}
    <button type="button" aria-label="Previous profile image" {disabled} onclick={() => rotate(-1)}>
      <Chevron direction="left" size={29} />
    </button>
    <button type="button" aria-label="Next profile image" {disabled} onclick={() => rotate(1)}>
      <Chevron size={29} />
    </button>
    <span class="sr" aria-live="polite" aria-atomic="true">
      Profile image {index + 1} of {artwork.length}, {value.replaceAll('-', ' ')}
    </span>
  {/if}
</div>

<style>
  .portrait {
    position: relative;
    display: flex;
    isolation: isolate;
    overflow: hidden;
    width: var(--portrait-size, clamp(135px, 15vw, 180px));
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow:
      0 0 0 1px #ffffff40,
      0 12px 40px #0005;
  }
  .image {
    position: absolute;
    inset: 0;
    animation: change var(--emphasis);
  }
  .portrait button {
    width: 50%;
    position: relative;
    display: grid;
    place-items: center;
    opacity: 0;
    background: #11111952;
    backdrop-filter: blur(0.5px);
    outline-offset: -6px;
  }
  .portrait button + button {
    border-left: 1px solid #ffffff3d;
  }
  @media (hover: hover) and (pointer: fine) {
    .portrait:hover button {
      opacity: 1;
    }
    .portrait button:hover:not(:disabled) {
      background: #ffffff1a;
    }
  }
  .portrait.flashed button,
  .portrait:has(:focus-visible) button {
    opacity: 1;
  }
  .portrait button:active:not(:disabled) {
    transform: none;
    background: #ffffff25;
  }
  @keyframes change {
    from {
      opacity: 0.65;
      transform: scale(1.045);
    }
  }
  @media (max-width: 680px) {
    .portrait {
      width: var(--portrait-size, 125px);
    }
  }
</style>
