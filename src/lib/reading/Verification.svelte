<script lang="ts">
  import { onDestroy } from 'svelte'
  import { unfold } from '../ui/motion'
  import Check from '@lucide/svelte/icons/check'
  import type { Story } from '../domain'
  import Chevron from '../ui/Chevron.svelte'
  import Resources from '../ui/Resources.svelte'
  let { story, inline = false }: { story: Story; inline?: boolean } = $props()
  const uid = $props.id()
  const checked = $derived(story.verification)
  const summary = $derived(
    checked ? 'This story has been fact-checked.' : 'This story hasn’t been checked yet.'
  )
  let visible = $state(false),
    expanded = $state(false),
    above = $state(true)
  let opener = $state<HTMLButtonElement>()
  let root = $state<HTMLDivElement>()
  let timer: ReturnType<typeof setTimeout>
  function show() {
    clearTimeout(timer)
    if (!opener) return
    const rect = opener.getBoundingClientRect()
    above = rect.top > Math.min(350, innerHeight / 2)
    visible = true
  }
  function hide() {
    clearTimeout(timer)
    visible = false
    expanded = false
  }
  function leave() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      if (!root?.contains(document.activeElement)) hide()
    }, 200)
  }
  onDestroy(() => clearTimeout(timer))
  $effect(() => {
    if (!visible) return
    function outside(e: Event) {
      if (!root?.contains(e.target as Node)) hide()
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        hide()
        opener?.focus()
      }
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  })
</script>

{#snippet mark()}
  <span class={['status', { verified: checked }]} aria-hidden="true"
    >{#if checked}<Check size={17} strokeWidth={2.2} />{:else}!{/if}</span
  >
{/snippet}
{#snippet breakdown()}
  <div id={uid + '-sources'}>
    {#if expanded}
      <div class="breakdown" transition:unfold>
        {#if checked}
          <p>
            Checked by <strong>{checked.verifier}</strong><br />{checked.date.includes('T') &&
            checked.date.endsWith('Z')
              ? new Date(checked.date).toLocaleString('en-GB', { timeZone: 'UTC' }) + ' UTC'
              : checked.date}
          </p>
          <Resources id={story.id} links={checked.links} files={checked.files} />
        {:else}
          <p>A fact-checker can verify this story by sharing three independent sources.</p>
        {/if}
      </div>
    {/if}
  </div>
{/snippet}
{#if inline}
  <div class="inline">
    <button
      class="summary"
      aria-controls={uid + '-sources'}
      aria-expanded={expanded}
      onclick={() => (expanded = !expanded)}
    >
      {@render mark()}<span>{summary}</span><Chevron direction={expanded ? 'up' : 'down'} />
    </button>
    {@render breakdown()}
  </div>
{:else}
  <div bind:this={root} class="verify">
    <button
      class="button"
      bind:this={opener}
      aria-label={summary}
      aria-expanded={visible}
      aria-controls={visible ? uid : undefined}
      onpointerenter={(e) => {
        if (e.pointerType === 'mouse') show()
      }}
      onpointerleave={leave}
      onclick={() => {
        if (!visible) show()
        else if (expanded) hide()
        else expanded = true
      }}
    >
      {@render mark()}
    </button>
    {#if visible}
      <div
        class={['tip', 'appear', { above }]}
        id={uid}
        role="group"
        aria-label="Fact-check details"
        onpointerenter={() => clearTimeout(timer)}
        onpointerleave={leave}
      >
        <button
          class="summary"
          aria-controls={uid + '-sources'}
          aria-expanded={expanded}
          onclick={() => (expanded = !expanded)}
          >{summary}<Chevron direction={expanded ? 'up' : 'down'} /></button
        >
        {@render breakdown()}
      </div>
    {/if}
  </div>
{/if}

<style>
  .verify {
    position: relative;
  }
  .button,
  .status {
    display: grid;
    place-items: center;
  }
  .button {
    border-radius: 50%;
    width: 35px;
    height: 35px;
  }
  .status {
    width: 26px;
    height: 26px;
    border-radius: 50%;
    color: var(--mustard);
    border: 1px solid #e2b54b3d;
    background: #e2b54b0d;
    font-family: var(--mono);
    font-size: 16px;
    flex: none;
    transition:
      transform 230ms var(--ease),
      color 190ms,
      border-color 190ms,
      background-color 190ms;
  }
  .verified {
    color: #d5d9de;
    background: #ffffff08;
    border-color: #ffffff30;
  }
  button:is(:hover, :focus-visible) .verified,
  .button[aria-expanded='true'] .verified {
    color: var(--green);
    background: #7dffc617;
    border-color: #7dffc645;
    transform: scale(1.05);
  }
  .tip {
    position: absolute;
    right: -5px;
    top: calc(100% + 5px);
    width: min(316px, calc(100vw - 114px));
    z-index: 15;
    border-radius: 17px;
    border: 1px solid var(--hover);
    padding: 10px 13px;
    background: #1f2027;
    box-shadow: 0 12px 42px #0008;
    overflow: auto;
    max-height: min(350px, 43vh);
  }
  .tip.above {
    top: auto;
    bottom: calc(100% + 5px);
  }
  .inline {
    flex: 1;
    min-width: 0;
  }
  .summary {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 36px;
    font-size: 13px;
    text-align: left;
    color: #c6c8d2;
    max-width: 100%;
  }
  .summary:hover {
    color: var(--aqua);
  }
  .breakdown {
    padding: 10px 0;
  }
  .breakdown p {
    font-size: 13px;
    margin: 0 0 9px;
  }
  strong {
    color: var(--text);
  }
</style>
