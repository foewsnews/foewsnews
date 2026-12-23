<script lang="ts">
  import { onMount } from 'svelte'
  import Pause from '@lucide/svelte/icons/pause'
  import Play from '@lucide/svelte/icons/play'
  import { artPath, cycle, galleries, type Art } from '../art'
  import { regions } from '../catalog'
  import Chevron from './Chevron.svelte'
  import RoleBadge from './RoleBadge.svelte'
  import Avatar from './Avatar.svelte'
  let {
    title,
    section,
    subtitle = '',
    avatar,
    guest = false,
    index = $bindable(0)
  }: {
    title: string
    section: string
    subtitle?: string
    avatar?: Art
    guest?: boolean
    index?: number
  } = $props()
  const slides = $derived(galleries[section] ?? galleries.writers)
  const map = $derived(
    Object.hasOwn(regions, section) ? '/maps/' + section + (section === 'global' ? '.svg' : '.png') : ''
  )
  let paused = $state(false),
    inView = $state(true),
    hidden = $state(false)
  let banner: HTMLElement
  let playing = $derived(!paused && inView && !hidden)
  function step(by: number) {
    index = (index + slides.length + by) % slides.length
  }
  onMount(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handleMotion = () => (paused = motion.matches)
    const visibility = () => (hidden = document.hidden)
    const observer = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting))
    observer.observe(banner)
    handleMotion()
    visibility()
    motion.addEventListener('change', handleMotion)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', handleMotion)
      document.removeEventListener('visibilitychange', visibility)
    }
  })
  $effect(() => {
    if (!playing) return
    const next = index + 1
    const timer = setTimeout(() => (index = next % slides.length), 12000)
    return () => clearTimeout(timer)
  })
</script>

<section class="hero" bind:this={banner} aria-label={title} aria-roledescription="carousel">
  <div class="art">
    {#each slides as art, i (art)}
      {#if i === index || art === cycle(slides, index + 1) || art === cycle(slides, index - 1)}
        <div class={['frame', { visible: i === index }]}>
          <img
            src={artPath(art)}
            fetchpriority={i === index ? 'high' : 'low'}
            alt=""
            onerror={(e) => e.currentTarget.setAttribute('hidden', '')}
          />
        </div>
      {/if}
    {/each}
  </div>
  {#if map}<img
      class={['map', { world: section === 'global' }]}
      alt=""
      src={map}
      onerror={(e) => e.currentTarget.setAttribute('hidden', '')}
    />{/if}
  <div class="hero-copy">
    {#if avatar}<Avatar art={avatar} size={65} />{/if}
    <h1 class={{ long: title.length > 10 }}>{title}</h1>
    {#if guest}<RoleBadge kind="guest" />{/if}
    {#if subtitle}<p>{subtitle}</p>{/if}
  </div>
  <div class="progress" aria-hidden="true">
    {#each slides as slide, i (slide)}<span class={{ current: index === i }}></span>{/each}
  </div>
  <div class="slide-controls">
    <button aria-label="Previous image" onclick={() => step(-1)}
      ><Chevron direction="left" size={15} /></button
    >
    <button
      aria-label={paused ? 'Play slideshow' : 'Pause slideshow'}
      onclick={() => (paused = !paused)}
      >{#if paused}<Play fill="currentColor" size={12} />{:else}<Pause
          fill="currentColor"
          size={12}
        />{/if}</button
    >
    <button aria-label="Next image" onclick={() => step(1)}><Chevron size={15} /></button>
  </div>
</section>

<style>
  .hero {
    isolation: isolate;
    position: relative;
    overflow: hidden;
    display: flex;
    align-items: center;
    min-height: clamp(242px, 22vw, 306px);
    padding: 36px 5% 52px;
    background: var(--page);
    border-radius: var(--radius);
    box-shadow: inset 0 0 0 1px #ffffff1f;
  }
  .art,
  .frame,
  .art:after,
  .hero:after {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .art {
    z-index: -3;
    background: var(--fallback);
  }
  .frame {
    opacity: 0;
    transition: opacity 0s 1.15s;
    background: var(--fallback);
  }
  @media (prefers-reduced-motion: reduce) {
    .frame {
      transition-delay: 0s;
    }
  }
  .frame.visible {
    opacity: 1;
    z-index: 1;
    transition: opacity 1.15s ease;
  }
  .frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 45%;
    transform: scale(1.05);
    transition: transform 14s linear;
  }
  .frame.visible img {
    transform: scale(1);
  }
  .art:after {
    content: '';
    z-index: 2;
    background:
      linear-gradient(
        90deg,
        rgba(6, 7, 10, 0.95),
        rgba(7, 8, 11, 0.6) 33%,
        rgba(9, 8, 12, 0.06) 57%,
        rgba(7, 8, 14, 0.32)
      ),
      linear-gradient(0deg, #06070b77, transparent 37%);
  }
  .hero:after {
    content: '';
    border: 1px solid #ffffff20;
    border-radius: inherit;
  }
  .map {
    position: absolute;
    right: 7%;
    top: 44%;
    transform: translateY(-50%);
    width: 35%;
    height: 81.25%;
    object-fit: contain;
    opacity: 0.92;
    filter: drop-shadow(0 6px 24px #0008);
    z-index: -1;
  }
  .map.world {
    width: 39%;
    right: 3.5%;
  }
  .hero-copy {
    max-width: 60%;
    display: flex;
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }
  h1 {
    font-size: clamp(50px, 5.1vw, 76px);
    letter-spacing: -0.066em;
    font-weight: 650;
    line-height: 1.04;
    text-shadow: 0 2px 18px #0004;
  }
  h1.long {
    font-size: clamp(38px, 4.4vw, 61px);
  }
  p {
    font-size: clamp(14px, 1.15vw, 17px);
    max-width: 400px;
    letter-spacing: -0.016em;
    color: var(--secondary);
    line-height: 1.46;
  }
  .slide-controls,
  .progress {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .slide-controls {
    right: 22px;
    bottom: 18px;
    padding: 2px;
    gap: 0;
    border: 1px solid #ffffff26;
    border-radius: 32px;
    background: #09090d69;
    backdrop-filter: blur(15px);
  }
  .slide-controls button {
    display: grid;
    place-items: center;
    width: 34px;
    height: 32px;
    border-radius: 24px;
    color: var(--text);
  }
  .slide-controls button:hover {
    background: #ffffff24;
  }
  .progress {
    left: 5%;
    bottom: 32px;
  }
  .progress span {
    width: 13px;
    height: 3px;
    border-radius: 6px;
    background: #ffffff55;
    transition:
      width var(--emphasis),
      background-color var(--quick);
  }
  .progress .current {
    width: 31px;
    background: white;
  }
  @media (max-width: 680px) {
    .hero {
      min-height: 222px;
      padding: 28px 21px 66px;
    }
    h1,
    h1.long {
      font-size: clamp(31px, 8.5vw, 46px);
    }
    p {
      font-size: 13px;
    }
    .progress {
      left: 22px;
      bottom: 24px;
    }
    .slide-controls {
      right: 11px;
      bottom: 10px;
    }
    .map {
      right: 3.5%;
      width: 40%;
      height: 66.25%;
      top: 38%;
    }
    .map.world {
      width: 44%;
      right: 2%;
    }
    .hero-copy {
      max-width: 62%;
    }
  }
</style>
