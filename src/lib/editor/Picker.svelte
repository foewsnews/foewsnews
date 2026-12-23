<script lang="ts">
  import Feedback from '../ui/Feedback.svelte'
  import { tick } from 'svelte'
  import Chevron from '../ui/Chevron.svelte'
  import Photo from '../ui/Photo.svelte'
  import Check from '@lucide/svelte/icons/check'
  import type { Art } from '../art'
  type Option = { id: string; name: string; art?: Art; map?: string }
  let {
    options,
    label,
    selected,
    change,
    problem
  }: {
    options: Option[]
    label: string
    selected: string
    change: (id: string) => void
    problem?: string
  } = $props()
  let open = $state(false)
  let trigger: HTMLButtonElement
  let root: HTMLDivElement
  let list = $state<HTMLDivElement>()
  const current = $derived(options.find((o) => o.id === selected) ?? options[0])
  const uid = $props.id()
  async function show() {
    if (open) {
      open = false
      return
    }
    open = true
    await tick()
    list?.querySelector<HTMLButtonElement>('[aria-pressed=true]')?.focus({ preventScroll: true })
  }
  function choose(id: string) {
    change(id)
    open = false
    trigger.focus({ preventScroll: true })
  }
  function keyboard(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      open = false
      trigger.focus()
      return
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const items = Array.from(list?.querySelectorAll('button') ?? [])
    const index = items.indexOf(e.currentTarget as HTMLButtonElement)
    const next =
      e.key === 'Home'
        ? 0
        : e.key === 'End'
          ? items.length - 1
          : (index + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length
    items[next]?.focus()
  }
  $effect(() => {
    if (!open) return
    const outside = (e: Event) => {
      if (!root.contains(e.target as Node)) open = false
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
    }
  })
</script>

{#snippet item(option: Option)}
  {#if option.art}<Photo art={option.art} size={480} />{/if}
  {#if option.map}<img src={option.map} alt="" width="24" height="22" />{/if}
  <span>{option.name}</span>
{/snippet}
<div class={['picker', { open }]} bind:this={root}>
  <button
    type="button"
    class={['choice', { pattern: current.art, invalid: problem }]}
    bind:this={trigger}
    aria-describedby={problem ? uid + '-error' : undefined}
    aria-expanded={open}
    aria-controls={open ? uid : undefined}
    aria-label={label + ', ' + current.name}
    onclick={show}
    onkeydown={(e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
    }}
  >
    {@render item(current)}<Chevron direction={open ? 'up' : 'down'} />
  </button>
  {#if open}
    <div class="options" bind:this={list} id={uid} role="group" aria-label={label}>
      {#each options as option (option.id)}
        <button
          type="button"
          class={['choice', { pattern: option.art }]}
          aria-pressed={option.id === current.id}
          onclick={() => choose(option.id)}
          onkeydown={keyboard}
        >
          {@render item(option)}{#if option.id === current.id}<Check size={16} />{/if}
        </button>
      {/each}
    </div>
  {/if}
  <Feedback id={uid + '-error'} message={problem} />
</div>

<style>
  .picker {
    position: relative;
    min-width: 0;
    max-width: 100%;
  }
  .picker.open {
    z-index: 20;
  }
  .choice {
    isolation: isolate;
    display: flex;
    align-items: center;
    gap: 10px;
    justify-content: space-between;
    width: 100%;
    position: relative;
    overflow: hidden;
    padding: 10px 14px;
    min-height: 44px;
    background: var(--panel);
    border: 1px solid var(--line);
    border-radius: 24px;
    text-align: left;
    font-size: 14px;
  }
  .choice:hover,
  .choice:focus-visible {
    background: #282931;
    border-color: var(--hover);
    --zoom: 1.04;
  }
  .choice span {
    margin-right: auto;
  }
  .pattern:after {
    content: '';
    position: absolute;
    inset: 0;
    background: #06060b91;
  }
  .choice > span,
  .choice :global(svg) {
    position: relative;
    z-index: 1;
  }
  .choice :global(span.photo) {
    position: absolute;
    z-index: -1;
  }
  img {
    object-fit: contain;
  }
  .options {
    position: absolute;
    top: calc(100% + 7px);
    left: 0;
    right: 0;
    min-width: 100%;
    padding: 8px;
    display: grid;
    gap: 5px;
    border: 1px solid var(--hover);
    border-radius: 22px;
    background: var(--panel);
    box-shadow: 0 12px 48px #000a;
    max-height: min(350px, 49dvh);
    overscroll-behavior: contain;
    overflow: auto;
    animation: open var(--motion);
  }
  .options .choice {
    min-height: 40px;
    padding: 8px 11px;
    font-size: 13px;
  }
  .options button[aria-pressed='true'] {
    border-color: color-mix(in srgb, var(--aqua) 54%, transparent);
  }
  @keyframes open {
    from {
      opacity: 0;
      transform: translateY(-5px);
    }
  }
</style>
