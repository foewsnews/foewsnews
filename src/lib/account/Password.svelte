<script lang="ts">
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback } from '../ui/notifications.svelte'
  import { tick } from 'svelte'
  import Secret from './Secret.svelte'
  import Key from '@lucide/svelte/icons/key-round'
  import { newPassword } from '../validate'
  import { send } from '../client'
  import type { Issues } from '../domain'

  let { accountId }: { accountId: string } = $props()
  let open = $state(false)
  let current = $state('')
  let next = $state('')
  let errors = $state<Issues>({})
  let busy = $state(false)
  const feedback = createFeedback()

  async function openForm() {
    if (open) {
      reset()
      return
    }
    open = true
    feedback.clear()
    await tick()
    document.getElementById('current')?.focus()
  }

  function reset() {
    open = false
    current = ''
    next = ''
    errors = {}
  }

  async function change(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    errors = {}
    const valid = newPassword.safeParse(next)
    if (!current) errors.current = 'Enter your current password.'
    if (!valid.success) errors.next = valid.error.issues[0].message
    if (errors.current || errors.next) {
      document.getElementById(errors.current ? 'current' : 'next')?.focus()
      return
    }
    busy = true
    const response = await send({ kind: 'password', accountId, current, next })
    busy = false
    if (response.ok) {
      reset()
      feedback.show('Password changed.')
    } else {
      errors = response.errors
      if (errors.current || errors.next)
        document.getElementById(errors.current ? 'current' : 'next')?.focus()
    }
  }
</script>

<div class="password">
  <button disabled={busy} class="trigger" aria-expanded={open} onclick={openForm}
    ><Key size={16} />Change password</button
  >
  {#if open}
    <form method="post" class="stack" novalidate onsubmit={change}>
      <Secret
        id="current"
        label="Current password"
        bind:value={current}
        error={errors.current}
        clear={() => (errors.current = '')}
        disabled={busy}
      />
      <Secret
        id="next"
        label="New password"
        creating
        bind:value={next}
        error={errors.next}
        clear={() => (errors.next = '')}
        disabled={busy}
      />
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
  {:else}
    <Feedback message={feedback.message} tone="success" />
  {/if}
</div>

<style>
  form {
    margin-top: 14px;
  }
  .trigger {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--subtle);
    min-height: 34px;
  }
  .trigger:hover {
    color: var(--rose);
  }
</style>
