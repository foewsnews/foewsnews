<script lang="ts">
  import { untrack } from 'svelte'
  import { fade } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import { page } from '$app/state'
  import { access, type Overview, type Writer } from '../domain'
  import { regions, topics } from '../catalog'
  import { cycle, deck } from '../art'
  import Photo from '../ui/Photo.svelte'
  import Hero from '../ui/Hero.svelte'
  import Feed from './Feed.svelte'
  import Lock from '@lucide/svelte/icons/lock-keyhole'
  let {
    data,
    region = 'global',
    writer
  }: { data: Overview & { feedSeed: number }; region?: string; writer?: Writer } = $props()
  const visit = untrack(() => data.feedSeed)
  let slide = $state(0)
  const title = $derived(writer?.name ?? regions[region])
  const pool = $derived(
    data.stories.filter((p) => (writer ? p.writer.id === writer.id : p.region === region))
  )
  const canRead = $derived(access(data.viewer).originals)
  const accessible = $derived(pool.filter((p) => canRead || p.region !== 'originals'))
  const choices = $derived(
    writer
      ? [...new Map(accessible.map((a) => [a.topic, { id: a.topic, name: a.topicLabel }])).values()]
      : topics[region]
  )
  const filter = $derived(choices.find((t) => t.id === page.url.searchParams.get('topic')))
  const stories = $derived(accessible.filter((p) => !filter || p.topic === filter.id))
  const seed = $derived(
    data.seed + Array.from(writer?.id ?? region).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  )
  const links = $derived(Object.keys(regions).filter((r) => r !== region))
  const base = $derived(page.url.pathname)
</script>

<svelte:head><title>{title} • Foews</title></svelte:head>
{#key title}
  <Hero
    bind:index={slide}
    section={writer ? 'writers' : region}
    {title}
    avatar={writer?.avatar}
    guest={writer?.guest}
  />
{/key}
{#if choices.length}
  <nav class="tiles" aria-label="Filter by topic">
    {#each choices as item, i (item.id)}
      <a
        href={filter === item ? base : base + '?topic=' + item.id}
        aria-current={filter === item ? 'true' : undefined}
        data-sveltekit-noscroll
      >
        {#key slide}
          <div
            class="tile-art"
            in:fade={{ duration: prefersReducedMotion.current ? 0 : 530 }}
            out:fade={{ duration: 0, delay: prefersReducedMotion.current ? 0 : 530 }}
          >
            <Photo art={cycle(deck, seed + i + 6 * slide)} size={480} />
          </div>
        {/key}
        <span>{item.name}</span>
      </a>
    {/each}
  </nav>
{/if}
{#if filter}<div class="breadcrumb">
    <a href={base} data-sveltekit-noscroll>{title}</a><span>•</span>{filter.name}
  </div>{/if}
{#if accessible.length || !writer || !pool.length}<Feed
    {stories}
    user={data.viewer}
    promoSeed={visit + seed}
  />{/if}
{#if writer && !canRead && pool.length > accessible.length}
  <a class="locked panel" href="/membership"
    ><Lock size={19} />Read {writer.name}’s Originals with a membership</a
  >
{/if}
<hr />
<nav class="more" aria-label="Explore other editions">
  {#each links as id (id)}<a class="pill" href={id === 'global' ? '/' : '/region/' + id}
      ><img
        alt=""
        width="19"
        height="19"
        src={'/maps/' + id + (id === 'global' ? '.svg' : '.png')}
      />{regions[id]}</a
    >{/each}
  <a href="/originals" class="pill">Foews Originals</a>
</nav>

<style>
  .tiles {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 12px;
    margin: 17px 0 29px;
  }
  .tiles a {
    isolation: isolate;
    position: relative;
    display: flex;
    align-items: end;
    min-height: clamp(92px, 8.5vw, 117px);
    border-radius: 17px;
    overflow: hidden;
    padding: 15px;
    color: white;
    background: var(--panel);
    box-shadow: 0 2px 6px #0001;
  }
  .tile-art {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .tiles a:after {
    content: '';
    position: absolute;
    inset: 0;
    border: 1px solid #ffffff20;
    border-radius: inherit;
    background: linear-gradient(0deg, #07070aeb 0%, #08080ba3 30%, transparent 77%);
    transition: border-color 0.2s;
  }
  .tiles span {
    z-index: 1;
    position: relative;
    line-height: 1.2;
    font-size: 14px;
    font-weight: 570;
    letter-spacing: -0.02em;
  }
  .tiles a[aria-current] {
    outline: 2px solid var(--aqua);
    outline-offset: 3px;
  }
  .tiles a:is(:hover, :focus-visible) {
    --zoom: 1.09;
    transform: translateY(-3px);
    box-shadow: 0 8px 20px #0004;
  }
  .tiles a:hover:after {
    border-color: #ffffff59;
  }
  .tiles a:active {
    transform: translateY(0);
  }
  .breadcrumb,
  .more,
  .locked {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .locked {
    margin-top: 16px;
  }
  .locked:hover {
    border-color: var(--aqua);
  }
  .breadcrumb {
    margin-bottom: 20px;
    font-size: 14px;
  }
  .breadcrumb a,
  .breadcrumb span {
    color: var(--muted);
  }
  .more {
    gap: 9px;
  }
  .more img {
    opacity: 0.83;
    object-fit: contain;
  }
  @media (max-width: 980px) {
    .tiles {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }
  @media (max-width: 600px) {
    .tiles {
      gap: 8px;
      margin: 11px 0 20px;
    }
    .tiles a {
      border-radius: 14px;
      min-height: 83px;
      padding: 10px;
    }
    .tiles span {
      font-size: 12px;
    }
    .more .pill {
      padding: 9px 12px;
      font-size: 12px;
    }
  }
  @media (max-width: 400px) {
    .tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .tiles a {
      min-height: 75px;
    }
  }
</style>
