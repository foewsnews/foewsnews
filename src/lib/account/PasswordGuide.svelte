<script lang="ts">
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import { passwordExample } from './passwordExample'
  import Check from '@lucide/svelte/icons/check'
  import { passwordRules } from '../validate'
  let {
    value,
    id,
    invalid,
    disabled
  }: { value: string; id: string; invalid: boolean; disabled: boolean } = $props()
  let sample = $state(passwordExample())

  function sampleMatched(character: string) {
    if (/[a-z]/.test(character)) return /[a-z]/.test(value)
    if (/[A-Z]/.test(character)) return /[A-Z]/.test(value)
    if (/\d/.test(character)) return /\d/.test(value)
    return /[^A-Za-z0-9\s]/.test(value)
  }
</script>

<div class="preview" class:invalid>
  <div class="example">
    <div class="preview-head">
      <span>A strong password can look like this</span>
      <button
        type="button"
        class="refresh"
        {disabled}
        aria-label="Generate another example"
        title="Generate another example"
        onclick={() => (sample = passwordExample())}
      >
        <span class="icon"><RefreshCw size={15} aria-hidden="true" /></span>
      </button>
    </div>
    <span class="sample" aria-live="polite" aria-atomic="true">
      {#key sample}
        <span class="characters">
          {#each Array.from(sample) as character, index (index)}
            <span class:matched={sampleMatched(character)}>{character}</span>
          {/each}
        </span>
      {/key}
    </span>
  </div>
  <div class="criteria" {id}>
    {#each passwordRules as rule (rule.label)}
      {@const met = rule.test(value)}
      <span class:met
        ><Check size={12} aria-hidden="true" /><span class="sr">{met ? 'Met. ' : 'Required. '}</span
        >{rule.label}</span
      >
    {/each}
  </div>
</div>

<style>
  .preview {
    container-type: inline-size;
    width: 100%;
    min-width: 0;
    padding: 10px clamp(10px, 2.4vw, 14px) 14px;
    background: #ffffff06;
    border: 1px solid var(--line);
    border-radius: 16px;
  }
  .example {
    display: grid;
    gap: 7px;
    position: relative;
  }
  .refresh {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: flex-start;
    justify-content: flex-end;
    z-index: 1;
    border-radius: 11px;
  }
  .refresh:active:not(:disabled) {
    transform: none;
  }
  .preview-head {
    display: flex;
    align-items: center;
    padding-right: 38px;
    min-height: 30px;
    color: var(--subtle);
    font-size: 12px;
  }
  .icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--muted);
    background-color: #ffffff08;
    transition:
      color var(--quick),
      background-color var(--quick);
  }
  .icon :global(svg) {
    transition: transform var(--emphasis);
  }
  .sample {
    display: grid;
    place-items: center;
    padding: 11px 0;
    background: #090a0f8a;
    border: 1px solid #ffffff0c;
    border-radius: 11px;
    color: var(--subtle);
    transition:
      border-color var(--quick),
      color var(--quick),
      transform var(--motion);
  }
  .characters {
    display: flex;
    gap: min(0.7cqi, 3px);
    font: 500 min(7cqi, 18px)/1.3 var(--mono);
    animation: reveal var(--motion);
  }
  .characters span {
    transition:
      color var(--quick),
      text-shadow var(--quick);
  }
  .matched {
    color: var(--green);
    text-shadow: 0 0 12px #73e6b137;
  }
  .example:is(:hover, :has(:focus-visible)) .sample {
    color: var(--text);
    border-color: var(--hover);
  }
  .refresh:is(:hover, :focus-visible):not(:disabled) .icon {
    color: var(--rose);
    background-color: #ff9bc417;
  }
  @media (prefers-reduced-motion: no-preference) {
    .example:is(:hover, :has(:focus-visible)) .sample {
      transform: scale(1.015);
    }
    .refresh:is(:hover, :focus-visible):not(:disabled) :global(svg) {
      transform: rotate(75deg);
    }
    .invalid .characters {
      animation: nudge 0.42s ease-in-out;
    }
  }
  @keyframes reveal {
    from {
      opacity: 0.35;
      transform: translateY(3px);
    }
  }
  @keyframes nudge {
    25% {
      transform: translateX(-3px);
    }
    50% {
      transform: translateX(3px);
    }
    75% {
      transform: translateX(-2px);
    }
  }
  .criteria {
    margin-top: 12px;
    display: flex;
    flex-wrap: wrap;
    gap: 7px 12px;
  }
  .criteria > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--muted);
    font-size: 12px;
    transition: color var(--quick);
  }
  .criteria :global(svg) {
    opacity: 0.3;
  }
  .criteria > span.met {
    color: var(--green);
  }
  .criteria .met :global(svg) {
    opacity: 1;
  }
  @container (max-width: 480px) {
    .criteria {
      display: grid;
      grid-template-columns: 1fr 1.1fr;
    }
  }
  @container (max-width: 255px) {
    .criteria {
      column-gap: 7px;
      grid-template-columns: max-content 1fr;
    }
    .criteria > span {
      font-size: 11px;
    }
  }
</style>
