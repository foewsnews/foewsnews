<script lang="ts">
  import { getPageFeedback } from '../ui/notifications.svelte'
  import Heart from '@lucide/svelte/icons/heart'
  import type { Story } from '../domain'
  import { send } from '../client'
  let { story, enabled }: { story: Story; enabled: boolean } = $props()
  const feedback = getPageFeedback()
  let busy = $state(false)
  async function react() {
    if (busy || !enabled) return
    busy = true
    const outcome = await send({ kind: 'react', id: story.id, liked: !story.liked })
    if (!outcome.ok) feedback.show(outcome.errors.form, 'error')
    busy = false
  }
</script>

<span class="reaction">
  <button
    aria-pressed={story.liked}
    aria-label={'Like this story, ' + story.likes + ' likes'}
    disabled={!enabled || busy}
    onclick={react}
  >
    {#key story.liked}<span class={{ beat: story.liked }}
        ><Heart fill={story.liked ? 'currentColor' : 'none'} size={17} strokeWidth={1.8} /></span
      >{/key}
    {story.likes}
  </button>
</span>

<style>
  .reaction {
    position: relative;
    display: inline-flex;
  }
  button {
    height: 34px;
    background: #ffffff06;
    border: 1px solid var(--line);
    border-radius: 24px;
    padding: 0 12px;
    color: var(--subtle);
    display: inline-flex;
    align-items: center;
    font-size: 12px;
    gap: 7px;
    font-variant-numeric: tabular-nums;
  }
  button:is(:hover, :focus-visible):not(:disabled),
  button[aria-pressed='true'] {
    color: var(--red);
    border-color: #ff6b7b4d;
    background: #ff455214;
    box-shadow: 0 0 18px #ff5b730d;
  }
  button span {
    transition: transform var(--motion);
  }
  button:hover:not(:disabled) span {
    transform: scale(1.09);
  }
  .beat {
    animation: beat var(--emphasis);
  }
  @keyframes beat {
    0% {
      transform: scale(0.75);
    }
    45% {
      transform: scale(1.35);
    }
    100% {
      transform: scale(1);
    }
  }
</style>
