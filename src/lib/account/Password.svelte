<script lang="ts">
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback } from '../ui/notifications.svelte'
  import { onDestroy } from 'svelte'
  import Eye from '@lucide/svelte/icons/eye'
  import EyeOff from '@lucide/svelte/icons/eye-off'
  import Key from '@lucide/svelte/icons/key-round'
  import Check from '@lucide/svelte/icons/check'
  import RefreshCw from '@lucide/svelte/icons/refresh-cw'
  import { passwordRules } from '../validate'
  import { send } from '../client'
  import type { Issues } from '../domain'

  let open = $state(false)
  let current = $state('')
  let next = $state('')
  let sample = $state('')
  let shown = $state([false, false])
  let errors = $state<Issues>({})
  let busy = $state(false)
  const feedback = createFeedback()
  let attempted = $state(false)
  let shaking = $state(false)
  let shakeTimer: ReturnType<typeof setTimeout> | undefined
  let shakeFrame: number | undefined
  const sampleCharacters = $derived(Array.from(sample))
  const missingRules = $derived(passwordRules.filter((rule) => !rule.test(next)))

  const nextError = $derived(
    attempted && missingRules.length
      ? 'Still needed: ' + missingRules.map((rule) => rule.label.toLowerCase()).join(', ') + '.'
      : errors.next
  )

  function randomIndex(length: number) {
    const value = new Uint32Array(1)
    globalThis.crypto.getRandomValues(value)
    return value[0] % length
  }

  function makeSample() {
    const lower = 'abcdefghijkmnopqrstuvwxyz'
    const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
    const digits = '23456789'
    const symbols = '!@#$%&*?'
    const all = lower + upper + digits + symbols
    const chars = [
      lower[randomIndex(lower.length)],
      upper[randomIndex(upper.length)],
      digits[randomIndex(digits.length)],
      symbols[randomIndex(symbols.length)]
    ]
    while (chars.length < 16) chars.push(all[randomIndex(all.length)])
    for (let i = chars.length - 1; i > 0; i--) {
      const j = randomIndex(i + 1)
      ;[chars[i], chars[j]] = [chars[j], chars[i]]
    }
    return chars.join('')
  }

  function stopShakeTimer() {
    if (shakeFrame !== undefined) cancelAnimationFrame(shakeFrame)
    if (shakeTimer) clearTimeout(shakeTimer)
    shakeFrame = undefined
    shakeTimer = undefined
  }

  function pulse() {
    shaking = false
    stopShakeTimer()
    shakeFrame = requestAnimationFrame(() => {
      shakeFrame = undefined
      shaking = true
      shakeTimer = setTimeout(() => (shaking = false), 520)
    })
  }

  function sampleMatched(character: string) {
    if (/[a-z]/.test(character)) return /[a-z]/.test(next)
    if (/[A-Z]/.test(character)) return /[A-Z]/.test(next)
    if (/\d/.test(character)) return /\d/.test(next)
    return /[^A-Za-z0-9\s]/.test(next)
  }

  function openForm() {
    if (open) {
      reset()
      return
    }
    open = true
    feedback.clear()
    sample = makeSample()
  }

  function reset() {
    open = false
    current = ''
    next = ''
    errors = {}
    shown = [false, false]
    attempted = false
    shaking = false
    stopShakeTimer()
  }

  async function change(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    attempted = true
    if (missingRules.length) {
      pulse()
      return
    }
    busy = true
    const response = await send({ kind: 'password', current, next })
    busy = false
    if (response.ok) {
      reset()
      feedback.show('Password changed.')
    } else {
      errors = response.errors
      if (response.errors.next) pulse()
    }
  }

  onDestroy(stopShakeTimer)
</script>

{#snippet reveal(i: number)}
  <button
    class="reveal"
    type="button"
    aria-label={(shown[i] ? 'Hide' : 'Show') + (i === 0 ? ' current' : ' new') + ' password'}
    aria-pressed={shown[i]}
    onclick={() => (shown[i] = !shown[i])}
  >
    {#if shown[i]}<EyeOff size={17} />{:else}<Eye size={17} />{/if}
  </button>
{/snippet}

<div class="password">
  <button disabled={busy} class="trigger" aria-expanded={open} onclick={openForm}
    ><Key size={16} />Change password</button
  >
  <Feedback message={feedback.message} tone="success" />
  {#if open}
    <form class="stack" novalidate onsubmit={change}>
      <div class="field">
        <label for="current">Current password</label>
        <div class="secret">
          <input
            id="current"
            type={shown[0] ? 'text' : 'password'}
            bind:value={current}
            autocomplete="current-password"
            aria-invalid={!!errors.current}
            aria-describedby={errors.current ? 'current-error' : undefined}
            oninput={() => (errors.current = '')}
          />{@render reveal(0)}
        </div>
        <Feedback id="current-error" message={errors.current} />
      </div>
      <div class="field">
        <label for="next">New password</label>
        <div class="secret">
          <input
            id="next"
            type={shown[1] ? 'text' : 'password'}
            bind:value={next}
            autocomplete="new-password"
            aria-invalid={!!nextError}
            aria-describedby={nextError ? 'next-error' : undefined}
            oninput={() => (errors.next = '')}
          />{@render reveal(1)}
        </div>
      </div>
      <div class="preview" aria-label="Password strength guide">
        <div class="preview-head">
          <span>A strong password can look like this</span>
          <button
            type="button"
            class="refresh"
            aria-label="Generate another example"
            onclick={() => (sample = makeSample())}><RefreshCw size={14} /></button
          >
        </div>
        <div class="sample" class:shake={shaking} aria-live="polite">
          {#each sampleCharacters as character, index (index)}
            <span class:matched={sampleMatched(character)}>{character}</span>
          {/each}
        </div>
        <p class="hint">Use your own mix of letters, numbers and symbols.</p>
        <div class="criteria">
          {#each passwordRules as rule (rule.label)}
            <span class:met={rule.test(next)}>
              <Check size={12} />{rule.label}
            </span>
          {/each}
        </div>
        <Feedback id="next-error" message={nextError} />
      </div>
      <Feedback message={errors.form} />
      <div class="row">
        <button type="submit" class="pill primary" disabled={busy}>Update password</button><button
          type="button"
          class="pill"
          disabled={busy}
          onclick={reset}>Cancel</button
        >
      </div>
    </form>
  {/if}
</div>

<style>
  form {
    margin-top: 14px;
  }
  .trigger,
  .reveal {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--subtle);
  }
  .trigger {
    min-height: 34px;
  }
  .trigger:hover,
  .reveal:hover,
  .refresh:hover {
    color: var(--rose);
  }
  .secret {
    position: relative;
  }
  input {
    padding-right: 39px;
  }
  .reveal {
    position: absolute;
    inset: 0 2px 0 auto;
    justify-content: center;
    width: 39px;
  }
  .preview {
    display: grid;
    gap: 10px;
    width: 100%;
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 15px;
    background: #ffffff06;
  }
  .preview-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    color: var(--subtle);
    font-size: 12px;
  }
  .refresh {
    display: grid;
    place-items: center;
    width: 28px;
    height: 28px;
    flex: none;
    color: var(--muted);
    border-radius: 8px;
  }
  .sample {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 2px;
    padding: 11px 8px;
    background: #090a0f8a;
    border: 1px solid #ffffff0c;
    border-radius: 11px;
    font: 600 clamp(14px, 2vw, 18px)/1.3 var(--mono);
    letter-spacing: 0.035em;
  }
  .sample span {
    color: var(--quiet);
    transition:
      color var(--quick),
      text-shadow var(--quick);
  }
  .sample span.matched {
    color: var(--green);
    text-shadow: 0 0 12px #73e6b137;
  }
  .sample.shake {
    animation: nudge 0.48s ease-in-out;
  }
  .hint {
    color: var(--quiet);
    font-size: 11px;
    line-height: 1.4;
  }
  .criteria {
    display: flex;
    flex-wrap: wrap;
    gap: 7px 12px;
  }
  .criteria span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--quiet);
    font-size: 11px;
  }
  .criteria span :global(svg) {
    opacity: 0.3;
  }
  .criteria span.met {
    color: var(--green);
  }
  .criteria span.met :global(svg) {
    opacity: 1;
  }
  @keyframes nudge {
    0%,
    100% {
      transform: translateX(0);
    }
    20%,
    60% {
      transform: translateX(-4px);
    }
    40%,
    80% {
      transform: translateX(4px);
    }
  }
</style>
