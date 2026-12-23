<script lang="ts">
  import { getPageFeedback } from '../ui/notifications.svelte'
  import { actionsFor, type Story, type Viewer } from '../domain'
  import { send } from '../client'
  import Photo from '../ui/Photo.svelte'
  import RoleBadge from '../ui/RoleBadge.svelte'
  import Avatar from '../ui/Avatar.svelte'
  import Chevron from '../ui/Chevron.svelte'
  import Heart from './Heart.svelte'
  import Verification from './Verification.svelte'
  import Flag from '@lucide/svelte/icons/flag'
  import Trash from '@lucide/svelte/icons/trash-2'
  import Review from '@lucide/svelte/icons/search-check'
  let {
    story,
    user,
    open,
    toggle,
    action
  }: {
    story: Story
    user: Viewer
    open: boolean
    toggle: (next: boolean) => void
    action: (kind: 'report' | 'delete' | 'verify') => void
  } = $props()
  const allowed = $derived(actionsFor(user, story))
  const hasActions = $derived(allowed.delete || allowed.report || allowed.verify)
  const feedback = getPageFeedback()
  let busy = $state(false)
  let gesture: { id: number; x: number; y: number } | null = null
  let skipClick = false
  function start(e: PointerEvent) {
    skipClick = false
    const target = e.target as Element
    if (!hasActions || e.button !== 0 || !e.isPrimary || target.closest('button,.by,.verify')) return
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY }
    target.setPointerCapture(e.pointerId)
  }
  function finish(e: PointerEvent) {
    if (!gesture || gesture.id !== e.pointerId) return
    const dx = e.clientX - gesture.x,
      dy = e.clientY - gesture.y
    gesture = null
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      skipClick = true
      toggle(dx < 0)
    }
  }
  function block(e: MouseEvent) {
    if (skipClick && e.detail) {
      e.preventDefault()
      e.stopPropagation()
      skipClick = false
    }
  }
  async function restore() {
    busy = true
    const result = await send({ kind: 'restore', id: story.id })
    if (result.ok) feedback.show('Story restored.')
    else feedback.show(result.errors.form, 'error')
    busy = false
  }
</script>

<div class={['holder', { open }]}>
  <article
    class="story"
    class:deleted={story.deleted}
    onpointerdown={start}
    onpointerup={finish}
    onpointercancel={() => (gesture = null)}
    onclickcapture={block}
  >
    <div class="cover"><Photo art={story.cover} size={480} /></div>
    <div class="main">
      <div class="meta">
        <span class="topic">{story.topicLabel}</span><span>{story.published}</span><span
          >{story.readTime}</span
        >
      </div>
      <h2>
        {#if story.deleted}{story.title}{:else}<a href={'/story/' + story.id} draggable="false"
            >{story.title}</a
          >{/if}
      </h2>
      {#if user.excerpts}<p>{story.excerpt}</p>{/if}
      <footer>
        {#if story.deleted}
          <span class="by"><Avatar art={story.writer.avatar} size={24} />{story.writer.name}</span>
        {:else}
          <a class="by" href={'/writers/' + story.writer.id}
            ><Avatar art={story.writer.avatar} size={24} /><span>{story.writer.name}</span
            >{#if story.writer.guest}<RoleBadge kind="guest" />{/if}</a
          >
          <div class="buttons">
            <Heart {story} enabled={allowed.like} />
            <Verification {story} />
          </div>
        {/if}
      </footer>
    </div>
    {#if story.deleted}
      <div class="restore">
        <button class="pill" disabled={busy} onclick={restore}>Restore</button>
      </div>
    {:else if hasActions}
      <button
        class="lip"
        aria-expanded={open}
        aria-label={open ? 'Hide story actions' : 'Show story actions'}
        onclick={() => toggle(!open)}><Chevron direction={open ? 'right' : 'left'} size={19} /></button
      >
    {/if}
  </article>
  {#if open && hasActions}
    <div class="operations" role="group" aria-label="Story actions">
      {#if allowed.report}<button
          class="bubble"
          title="Report story"
          aria-label="Report story"
          onclick={() => action('report')}><Flag size={17} /></button
        >{/if}
      {#if allowed.verify}<button
          class="bubble"
          title="Fact-check story"
          aria-label="Fact-check story"
          onclick={() => action('verify')}><Review size={19} /></button
        >{/if}
      {#if allowed.delete}<button
          class="bubble danger"
          title="Delete story"
          aria-label="Delete story"
          onclick={() => action('delete')}><Trash size={17} /></button
        >{/if}
    </div>
  {/if}
</div>

<style>
  .holder {
    position: relative;
    min-width: 0;
    padding-right: 0;
    transition: padding-right var(--motion);
  }
  .open {
    padding-right: 69px;
  }
  .story {
    --pad: 22px;
    display: grid;
    grid-template-columns: clamp(170px, 23%, 270px) minmax(0, 1fr);
    position: relative;
    border-radius: 21px;
    border: 1px solid var(--line);
    background: var(--surface);
    transition:
      background-color var(--quick),
      border-color var(--quick),
      box-shadow var(--motion);
    touch-action: pan-y pinch-zoom;
  }
  .story:has(.buttons :global(button[aria-expanded='true'])) {
    z-index: 5;
  }
  .story:hover {
    border-color: var(--hover);
    box-shadow: 0 12px 38px #0002;
    background: var(--panel);
    --zoom: 1.04;
  }
  .cover {
    position: relative;
    border-radius: 20px 0 0 20px;
    overflow: hidden;
  }
  .main {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;
    padding: var(--pad) calc(var(--pad) + 10px) calc(var(--pad) - 5px) calc(var(--pad) + 4px);
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    font-family: var(--mono);
    font-size: 11px;
    color: var(--muted);
    letter-spacing: 0;
  }
  .meta span + span:before {
    content: '·';
    color: var(--quiet);
    margin-right: 12px;
  }
  .topic {
    color: var(--aqua);
  }
  h2 {
    margin: 8px 0;
    font-size: clamp(19px, 1.8vw, 25px);
    line-height: 1.25;
    letter-spacing: -0.032em;
  }
  h2 a:after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 20px;
  }
  p {
    display: -webkit-box;
    overflow: hidden;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    line-height: 1.56;
    font-size: 14px;
    color: var(--muted);
  }
  .story:is(:hover, :focus-within) p {
    -webkit-line-clamp: unset;
    line-clamp: unset;
  }
  footer,
  .by,
  .buttons {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  footer {
    margin-top: auto;
    padding-top: 16px;
    justify-content: space-between;
  }
  .by,
  .buttons {
    position: relative;
    font-size: 13px;
    font-weight: 510;
    color: var(--secondary);
  }
  .by {
    min-width: 0;
    flex-wrap: wrap;
    row-gap: 5px;
  }
  .by:hover {
    color: var(--rose);
  }
  .buttons {
    gap: 7px;
    flex: none;
  }
  .restore {
    display: flex;
    grid-area: 1 / 3;
    align-self: center;
    margin-right: calc(var(--pad) + 10px);
  }
  .lip {
    position: absolute;
    right: 0;
    top: 50%;
    margin-top: -26px;
    height: 52px;
    width: 25px;
    border: 1px solid transparent;
    border-right: none;
    border-radius: 15px 0 0 15px;
    display: grid;
    place-items: center;
    opacity: 0;
  }
  .lip:is(:hover, :focus-visible),
  .open .lip {
    opacity: 1;
    background: #ffffff09;
    color: var(--aqua);
    border-color: var(--line);
  }
  .open:has(.operations button:nth-child(3)) .story {
    min-height: 140px;
  }
  .operations {
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%);
    border: 1px solid var(--line);
    padding: 7px;
    display: grid;
    gap: 6px;
    border-radius: 30px;
    background: var(--surface);
    animation: reveal var(--motion);
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: translate(5px, -50%) scale(0.94);
    }
  }
  :global(.compact) .story {
    --pad: 12px;
    grid-template-columns: clamp(130px, 17%, 200px) minmax(0, 1fr);
  }
  :global(.compact) h2 {
    font-size: 18px;
    margin: 4px 0;
  }
  :global(.compact) footer,
  :global(.brief) footer {
    padding-top: 6px;
  }
  :global(.compact) p {
    font-size: 13px;
    -webkit-line-clamp: 1;
    line-clamp: 1;
  }
  :global(.brief) .story {
    --pad: 14px;
    grid-template-columns: clamp(130px, 17%, 200px) minmax(0, 1fr);
  }
  :global(.compact.brief) .story {
    --pad: 10px;
  }
  @media (hover: none) {
    .lip {
      opacity: 0.75;
      background: #ffffff06;
    }
    .story:hover p {
      -webkit-line-clamp: 2;
      line-clamp: 2;
    }
  }
  @media (max-width: 680px) {
    .story,
    :global(.compact) .story,
    :global(.brief) .story {
      --pad: 16px;
      display: flex;
      flex-direction: column;
    }
    .cover {
      height: clamp(108px, 33vw, 162px);
      border-radius: 20px 20px 0 0;
    }
    .story.deleted {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
    }
    .deleted .cover {
      grid-area: 1 / 1 / 2 / -1;
    }
    .restore {
      grid-area: 1 / 2 / 3;
      margin-right: var(--pad);
      background: inherit;
      border-radius: 100px;
      z-index: 1;
    }
    .main {
      padding: var(--pad);
    }
    .meta {
      gap: 7px;
      font-size: 10px;
    }
    .meta span + span:before {
      margin-right: 7px;
    }
    h2 {
      font-size: 19px;
      padding-right: 9px;
    }
    p {
      font-size: 13px;
      padding-right: 10px;
    }
    .lip {
      width: 24px;
    }
    .by {
      gap: 7px;
      flex: 1;
      font-size: 12px;
    }
    .buttons {
      gap: 3px;
    }
    .open {
      padding-right: 54px;
    }
    .operations {
      padding: 4px;
      gap: 4px;
    }
    .open footer {
      flex-wrap: wrap;
    }
    .open .main {
      padding-right: 22px;
    }
    :global(.compact) .cover,
    :global(.brief) .cover {
      height: 68px;
    }
    :global(.compact) .story {
      --pad: 12px;
    }
    :global(.compact.brief) .cover {
      height: 42px;
    }
  }
</style>
