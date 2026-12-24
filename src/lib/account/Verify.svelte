<script lang="ts">
  import { onMount, untrack, tick } from 'svelte'
  import RotateCw from '@lucide/svelte/icons/rotate-cw'
  import type { CodeStep, ResetStep } from '../domain'
  import { request } from '../client'
  import Dialog from '../ui/Dialog.svelte'
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback } from '../ui/notifications.svelte'
  import CodeInput from './CodeInput.svelte'
  let {
    initial,
    close,
    complete,
    reset
  }: {
    initial: CodeStep
    close: () => void
    complete: () => void | Promise<void>
    reset?: (step: ResetStep) => void
  } = $props()
  let step = $state(untrack(() => initial))
  let value = $state('')
  let error = $state('')
  let busy = $state(false)
  let ended = $state(false)
  let input: CodeInput
  let now = $state(Date.now())
  const feedback = createFeedback()
  const wait = $derived(Math.max(0, Math.ceil((step.resendAt - now) / 1000)))
  const expired = $derived(now >= step.expiresAt)
  const title = $derived(step.channel === 'phone' ? 'Verify your phone' : 'Verify your email')
  onMount(() => {
    const timer = setInterval(() => (now = Date.now()), 500)
    return () => clearInterval(timer)
  })

  function dismiss() {
    if (busy) return
    void request({ kind: 'cancel-flow', token: step.token })
    close()
  }
  function clear() {
    error = ''
    feedback.clear()
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy || ended || expired) return
    if (value.length !== 6) {
      error = 'Enter all six digits.'
      input.focus()
      return
    }
    await advance(false)
  }
  async function advance(resend: boolean) {
    if (busy || ended || expired || (resend && wait)) return
    busy = true
    clear()
    const token = step.token
    const response = await request(
      resend ? { kind: 'resend-code', token } : { kind: 'verify-code', token, code: value }
    )
    busy = false
    now = Date.now()
    if (!response.ok) {
      error = response.errors.code ?? response.errors.form
      ended = response.ended ?? false
      if (!ended) input.focus(true)
      return
    }
    value = ''
    if (response.step?.kind === 'code') {
      step = response.step
      if (resend) feedback.show('A fresh code is ready.')
      await tick()
      input.focus()
    } else if (response.step?.kind === 'reset' && reset) reset(response.step)
    else if (!response.step) await complete()
    else error = 'Close this window and try again.'
  }
</script>

<Dialog label={title} art={step.channel === 'phone' ? 'ginkgo' : 'sakura'} close={dismiss}>
  <form method="post" class="stack" novalidate onsubmit={submit}>
    {#key step.channel}
      <div class="intro stack tight">
        <h2>{title}</h2>
        <p id="code-hint" aria-live="polite">
          Enter the six-digit {step.channel === 'phone' ? 'text message' : 'email'} code for
          <strong>{step.destination}</strong>.
        </p>
      </div>
    {/key}
    <CodeInput
      bind:this={input}
      bind:value
      invalid={!!error}
      disabled={busy || ended || expired}
      {clear}
    />
    <Feedback
      id="code-error"
      message={expired ? 'This code has expired. Close this window and try again.' : error}
    />
    <Feedback message={feedback.message} tone="success" />
    <div class="row actions">
      <button class="pill primary" type="submit" disabled={busy || ended || expired}
        >{busy ? 'One moment…' : 'Verify'}</button
      >
      <button
        type="button"
        class="resend"
        disabled={busy || ended || wait > 0 || expired}
        onclick={() => advance(true)}
      >
        <RotateCw size={14} />
        {wait > 0 ? 'Resend in ' + wait + 's' : 'Resend code'}
      </button>
    </div>
    {#if step.demoSuffix}
      <p class="demo">
        Demo • Use six digits ending in <strong>{step.demoSuffix}</strong>. No message is sent.
      </p>
    {/if}
  </form>
</Dialog>

<style>
  .intro {
    animation: arrive var(--motion);
  }
  .intro strong {
    color: var(--secondary);
    font-weight: 500;
  }
  .actions {
    justify-content: space-between;
  }
  .resend {
    display: flex;
    gap: 7px;
    align-items: center;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    min-height: 42px;
    color: var(--aqua);
  }
  .resend:disabled {
    color: var(--muted);
    opacity: 1;
  }
  .resend:hover:not(:disabled) {
    color: var(--text);
  }
  .primary {
    min-width: 110px;
  }
  .demo {
    font-size: 12px;
    color: var(--muted);
  }
  .demo strong {
    color: var(--text);
    font-family: var(--mono);
  }
  @keyframes arrive {
    from {
      opacity: 0;
      transform: translateX(6px);
    }
  }
</style>
