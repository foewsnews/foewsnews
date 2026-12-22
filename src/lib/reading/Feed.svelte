<script lang="ts">
  import { access, plans, type Story, type Viewer } from '../domain'
  import { promotions } from './promotions'
  import Photo from '../ui/Photo.svelte'
  import StoryCard from './StoryCard.svelte'
  import ActionDialog from './ActionDialog.svelte'
  import { afterNavigate } from '$app/navigation'
  let { stories, user, promoSeed }: { stories: Story[]; user: Viewer; promoSeed?: number } = $props()
  let open = $state<number | null>(null)
  let modal = $state<{ kind: 'report' | 'delete' | 'verify'; story: Story } | null>(null)
  const caps = $derived(access(user))
  const slots = $derived(
    promoSeed !== undefined && !caps.originals && !caps.readOnly
      ? promotions(stories.length, promoSeed)
      : null
  )
  afterNavigate(() => {
    open = null
    modal = null
  })
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape') open = null
  }}
/>
<div class="feed">
  {#each stories as story, i (story.id)}
    {@const prompt = slots?.get(i + 1)}
    <StoryCard
      {story}
      {user}
      open={open === story.id}
      toggle={(next) => (open = next ? story.id : null)}
      action={(kind) => {
        open = null
        modal = { kind, story }
      }}
    />
    {#if prompt}
      <a class="promo" href="/membership">
        <Photo art={prompt.image} />
        <div>
          <span class="kicker">Foews {plans.plus.name}</span>
          <strong>{prompt.message}</strong>
          <span>Just stories for {plans.plus.price} a month.</span>
        </div>
        <span class="pill">See plans</span>
      </a>
    {/if}
  {:else}
    <div class="empty"><p>No stories here yet.</p></div>
  {/each}
</div>
{#if modal}<ActionDialog
    action={modal.kind}
    story={modal.story}
    {user}
    close={() => (modal = null)}
  />{/if}

<style>
  .feed {
    display: grid;
    gap: 15px;
  }
  :global(.compact) .feed {
    gap: 5px;
  }
  .promo {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    padding: clamp(22px, 3vw, 40px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-radius: 20px;
    gap: 18px;
    border: 1px solid #ffffff1a;
    flex-wrap: wrap;
  }
  .promo:before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, #09090dee, #09090dad 42%, #06060933);
    z-index: 1;
  }
  .promo:is(:hover, :focus-visible) {
    --zoom: 1.06;
    border-color: var(--hover);
  }
  .promo:is(:hover, :focus-visible) .pill {
    background: #281e29d9;
    border-color: #ffb6d685;
    color: #ffd1e7;
    transform: translateY(-2px);
  }
  .promo:active {
    transform: scale(0.994);
    transition-duration: 90ms;
  }
  .promo div,
  .promo .pill {
    position: relative;
    z-index: 2;
  }
  .promo div {
    display: grid;
    gap: 6px;
    font-size: 14px;
    color: #eaebf2;
  }
  .promo strong {
    font-size: clamp(23px, 3vw, 36px);
    line-height: 1.2;
    color: white;
    letter-spacing: -0.04em;
  }
  .promo .kicker {
    color: #ffb4d7;
  }
  .pill {
    transition:
      color 190ms,
      background-color 200ms,
      border-color 200ms,
      transform 220ms var(--ease);
    background: #121219a6;
    backdrop-filter: blur(16px);
    border-color: #ffffff57;
  }
  :global(.compact) .promo {
    padding: 18px 24px;
  }
</style>
