<script lang="ts">
  import type { Snippet } from 'svelte'
  import { fade } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import type { Note } from './notifications.svelte'

  let {
    message,
    tone = 'error',
    id,
    floating = false,
    children
  }: {
    message?: string | Note
    tone?: Note['tone']
    id?: string
    floating?: boolean
    children?: Snippet
  } = $props()

  const text = $derived(typeof message === 'string' ? message : message?.text)
  const color = $derived(typeof message === 'object' ? message.tone : tone)
</script>

<span
  {id}
  class="region"
  class:floating
  role={tone === 'error' && !id && !floating ? 'alert' : 'status'}
  aria-atomic="true"
>
  {#if text}
    <span
      class={['feedback', color]}
      transition:fade={{ duration: prefersReducedMotion.current ? 0 : 240 }}
    >
      {text}{#if children}
        {@render children()}{/if}
    </span>
  {/if}
</span>

<style>
  .region {
    display: block;
    font-size: 13px;
    line-height: 1.55;
    max-width: 100%;
    min-width: 0;
  }
  .region:empty {
    position: absolute;
    width: 1px;
    height: 1px;
    clip-path: inset(50%);
    overflow: hidden;
  }
  .feedback {
    display: block;
    color: var(--muted);
    font-weight: 450;
  }
  .success {
    color: var(--green);
  }
  .error {
    color: var(--red);
  }
  .warning {
    color: var(--mustard);
  }
  .floating {
    position: fixed;
    bottom: 24px;
    inset-inline: var(--rail) 0;
    margin-inline: auto;
    max-width: min(440px, calc(100vw - var(--rail) - 32px));
    width: fit-content;
    text-align: center;
    z-index: 26;
    pointer-events: none;
  }
  .floating .feedback {
    background: var(--panel);
    border-radius: 20px;
    padding: 9px 16px;
    box-shadow:
      inset 0 0 0 1px var(--line),
      0 5px 22px #0005;
  }
  @media (max-width: 760px) {
    .floating {
      bottom: calc(80px + env(safe-area-inset-bottom));
    }
  }
</style>
