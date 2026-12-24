<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import X from '@lucide/svelte/icons/x'
  import Photo from './Photo.svelte'
  import type { Art } from '../art'
  let {
    label,
    art = 'ginkgo',
    close,
    danger = false,
    fallbackFocus,
    children
  }: {
    label: string
    art?: Art
    close: () => void
    danger?: boolean
    fallbackFocus?: HTMLElement
    children: Snippet
  } = $props()
  let dialog: HTMLDialogElement
  onMount(() => {
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      const target =
        trigger instanceof HTMLElement && trigger.isConnected && trigger !== document.body
          ? trigger
          : fallbackFocus
      target?.focus({ preventScroll: true })
    }
  })
</script>

<dialog
  class:destructive={danger}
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
  dialog.destructive {
    background:
      linear-gradient(125deg, #741f2e4a, #45151e17), color-mix(in srgb, var(--panel) 90%, transparent);
    backdrop-filter: blur(20px);
    border-color: color-mix(in srgb, var(--red) 30%, transparent);
  }
  dialog[open] {
    animation: enter var(--motion);
  }
  dialog::backdrop {
    background: #050508bf;
    backdrop-filter: blur(5px);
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
  .destructive .stamp {
    opacity: 0.17;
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
