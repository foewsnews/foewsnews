<script lang="ts">
  import { artwork, cycle, type Art } from '../art'
  import Photo from '../ui/Photo.svelte'
  import Chevron from '../ui/Chevron.svelte'

  let { value = $bindable(), disabled }: { value: Art; disabled: boolean } = $props()
  function rotate(direction: number) {
    value = cycle(artwork, artwork.indexOf(value) + direction)
  }
</script>

<div class="picker">
  <button
    type="button"
    class="bubble"
    aria-label="Previous profile image"
    {disabled}
    onclick={() => rotate(-1)}><Chevron direction="left" size={20} /></button
  >
  <div class="picture">
    {#key value}<div class="art"><Photo art={value} size={480} priority /></div>{/key}
  </div>
  <button
    type="button"
    class="bubble"
    aria-label="Next profile image"
    {disabled}
    onclick={() => rotate(1)}><Chevron size={20} /></button
  >
  <span class="sr" aria-live="polite"
    >Profile image {artwork.indexOf(value) + 1} of {artwork.length}, {value.replaceAll('-', ' ')}</span
  >
</div>

<style>
  .picker {
    display: flex;
    align-items: center;
    justify-content: center;
    isolation: isolate;
  }
  .picture {
    width: clamp(128px, 15vw, 172px);
    aspect-ratio: 1;
    border-radius: 50%;
    overflow: hidden;
    box-shadow:
      0 0 0 1px #ffffff42,
      0 16px 54px #0007;
    position: relative;
    background: var(--page);
  }
  .art {
    position: absolute;
    inset: 0;
    animation: open var(--emphasis);
  }
  .bubble {
    position: relative;
    z-index: 1;
    background: #15161ed6;
    backdrop-filter: blur(10px);
    border-color: #ffffff30;
    width: 40px;
    height: 40px;
  }
  .bubble:first-of-type {
    margin-right: -12px;
  }
  .bubble:last-of-type {
    margin-left: -12px;
  }
  .bubble:hover:not(:disabled) {
    color: var(--rose);
    background: var(--panel);
  }
  @keyframes open {
    from {
      opacity: 0.5;
      transform: scale(1.09);
    }
  }
  @media (max-width: 700px) {
    .picture {
      width: 90px;
    }
  }
</style>
