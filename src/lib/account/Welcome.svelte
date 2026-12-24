<script lang="ts">
  import { onMount } from 'svelte'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import type { Art } from '../art'
  import Photo from '../ui/Photo.svelte'
  let { avatar, name }: { avatar: Art; name: string } = $props()
  let heading: HTMLHeadingElement
  onMount(() => {
    heading.focus({ preventScroll: true })
    heading.scrollIntoView({ block: 'nearest' })
  })
</script>

<div class="welcome">
  <div class="print"><Photo art={avatar} priority /></div>
  <div class="seal"><img src="/foews.svg" width="64" height="64" alt="" /></div>
  <div class="copy">
    <p class="kicker">Account created</p>
    <h1 bind:this={heading} tabindex="-1">Welcome to Foews, {name.split(' ')[0]}.</h1>
    <p>Your profile is ready. The next story could be yours.</p>
  </div>
  <a class="pill primary" href="/">Explore the feed <ArrowRight size={16} /></a>
</div>

<style>
  .welcome {
    isolation: isolate;
    position: relative;
    overflow: hidden;
    width: min(820px, 100%);
    margin-inline: auto;
    padding: clamp(54px, 8vw, 95px) clamp(20px, 4vw, 48px);
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    text-align: center;
    display: grid;
    justify-items: center;
    gap: 32px;
    animation: settle 0.68s var(--ease);
  }
  .print {
    position: absolute;
    inset: 0;
    z-index: -1;
    opacity: 0.34;
    mask-image: linear-gradient(115deg, #000, transparent 58%, #000);
  }
  .seal {
    width: 106px;
    aspect-ratio: 1;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--text);
    position: relative;
    box-shadow: 0 20px 70px #0006;
    animation: pop 0.82s var(--ease) both;
  }
  .seal:after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1px solid var(--rose);
    opacity: 0;
    animation: ring 1.1s 0.27s var(--ease);
  }
  img {
    filter: invert(1);
  }
  .copy {
    display: grid;
    gap: 12px;
    animation: rise 0.65s 0.22s var(--ease) both;
  }
  .kicker {
    color: var(--green);
  }
  h1 {
    font-size: clamp(32px, 4vw, 50px);
    outline: 0;
  }
  .copy p:last-child {
    color: var(--secondary);
  }
  .pill {
    animation: rise 0.55s 0.36s var(--ease) both;
  }
  @media (max-height: 650px) {
    .welcome {
      padding-block: 30px;
      gap: 21px;
    }
    .seal {
      width: 80px;
    }
    img {
      width: 48px;
      height: 48px;
    }
    .copy {
      gap: 9px;
    }
  }
  @keyframes settle {
    from {
      opacity: 0.4;
      transform: scale(0.97);
      border-radius: 54px;
    }
  }
  @keyframes pop {
    0% {
      opacity: 0;
      transform: scale(0.55) rotate(-12deg);
    }
    60% {
      opacity: 1;
      transform: scale(1.07) rotate(2deg);
    }
  }
  @keyframes ring {
    from {
      opacity: 0.75;
      transform: scale(0.95);
    }
    to {
      opacity: 0;
      transform: scale(1.65);
    }
  }
  @keyframes rise {
    from {
      opacity: 0;
      transform: translateY(12px);
    }
  }
</style>
