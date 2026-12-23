<script lang="ts">
  import { access, type Story, type Viewer } from '../domain'
  import { promotion } from '../art'
  import Photo from '../ui/Photo.svelte'
  import StoryCard from './StoryCard.svelte'
  import ActionDialog from './ActionDialog.svelte'
  import { afterNavigate } from '$app/navigation'
  let {
    stories,
    user,
    seed,
    ads = true
  }: { stories: Story[]; user: Viewer; seed: number; ads?: boolean } = $props()
  let open = $state<number | null>(null)
  let modal = $state<{ kind: 'report' | 'delete' | 'verify'; story: Story } | null>(null)
  const caps = $derived(access(user))
  const ad = $derived(ads && !caps.originals && !caps.readOnly ? promotion(stories.length, seed) : null)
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
    {#if ad && i + 1 === ad.after}
      <a class="promo" href="/membership">
        <Photo art={ad.image} />
        <div>
          <span class="kicker">Foews Originals</span><strong>{ad.message}</strong><span
            >Go ad-free from €1.99 a month.</span
          >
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
  .promo:hover {
    --zoom: 1.06;
    border-color: var(--hover);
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
    color: var(--text);
  }
  .promo strong {
    font-size: clamp(23px, 3vw, 36px);
    line-height: 1.2;
    color: white;
    letter-spacing: -0.04em;
  }
  .promo .kicker {
    color: var(--blush);
  }
  .pill {
    background: #121219a6;
    backdrop-filter: blur(16px);
    border-color: #ffffff57;
  }
  :global(.compact) .promo {
    padding: 18px 24px;
  }
</style>
