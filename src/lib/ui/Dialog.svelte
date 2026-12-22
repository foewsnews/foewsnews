<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { fade } from 'svelte/transition'
  import { prefersReducedMotion } from 'svelte/motion'
  import X from '@lucide/svelte/icons/x'
  import Photo from './Photo.svelte'
  import type { Art } from '../art'
  let {
    label,
    art = 'ginkgo',
    close,
    children
  }: { label: string; art?: Art; close: () => void; children: Snippet } = $props()
  let dialog: HTMLDialogElement
  onMount(() => {
    const element = dialog
    element.showModal()
    return () => element.close()
  })
</script>

<dialog
  out:fade|global={{ duration: prefersReducedMotion.current ? 0 : 140 }}
  closedby="any"
  bind:this={dialog}
  aria-label={label}
  oncancel={(e) => {
    e.preventDefault()
    close()
  }}
  onclick={(event) => {
    if (event.target === dialog) close()
  }}
>
  <div class="paper">
    <div class="stamp"><Photo {art} size={480} priority /></div>
    <button class="dismiss bubble" aria-label="Close dialog" onclick={close}><X size={18} /></button>
    <div class="stack">{@render children()}</div>
  </div>
</dialog>

<style>
  dialog {
    background: var(--panel);
    color: var(--text);
    border: 1px solid #ffffff29;
    box-shadow: 0 34px 110px #000b;
    border-radius: 26px;
    padding: 0;
    width: min(480px, calc(100vw - 28px));
    max-height: 88dvh;
    overscroll-behavior: contain;
  }
  dialog[open] {
    animation: enter 0.22s var(--ease);
  }
  dialog::backdrop {
    background: #050508bf;
    backdrop-filter: blur(5px);
    transition: opacity 140ms ease;
  }
  dialog:global([inert])::backdrop {
    opacity: 0;
  }
  @starting-style {
    dialog[open]::backdrop {
      opacity: 0;
    }
  }
  .paper {
    isolation: isolate;
    position: relative;
    padding: clamp(23px, 5vw, 36px);
    overflow: hidden;
  }
  .stack {
    position: relative;
  }
  .stamp {
    position: absolute;
    top: -95px;
    right: -95px;
    width: 430px;
    height: 430px;
    opacity: 0.27;
    mask-image: radial-gradient(closest-side, #000 22%, transparent 100%);
    pointer-events: none;
  }
  .dismiss {
    position: absolute;
    top: 15px;
    right: 15px;
    z-index: 2;
  }
  .stack :global(h2) {
    padding-right: 34px;
  }
  @keyframes enter {
    from {
      opacity: 0;
      transform: translateY(7px) scale(0.98);
    }
  }
</style>
