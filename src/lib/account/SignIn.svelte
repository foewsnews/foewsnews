<script lang="ts">
  import { tick, onMount } from 'svelte'
  import Pencil from '@lucide/svelte/icons/pencil'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import { request, refresh } from '../client'
  import type { CodeStep, ResetStep } from '../domain'
  import { email, newPassword } from '../validate'
  import Dialog from '../ui/Dialog.svelte'
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback, getPageFeedback } from '../ui/notifications.svelte'
  import Secret from './Secret.svelte'
  import PasswordRules from './PasswordRules.svelte'
  import Verify from './Verify.svelte'

  let { close, passwordSuffix }: { close: () => void; passwordSuffix?: string } = $props()
  type Screen = 'email' | 'password' | 'reset' | 'help'
  let screen = $state<Screen>('email')
  let address = $state('')
  let password = $state('')
  let challenge = $state<CodeStep>()
  let recovery = $state<ResetStep>()
  let busy = $state(false)
  let error = $state('')
  const saved = createFeedback()
  const feedback = getPageFeedback()
  const title = $derived(
    {
      email: 'Welcome back',
      password: 'Enter your password',
      reset: 'Choose a new password',
      help: 'A little memory jog'
    }[screen]
  )

  async function focus() {
    await tick()
    const field = document.getElementById('signin-' + screen)
    field?.focus({ preventScroll: true })
  }
  onMount(() => {
    void focus()
  })
  function dismiss() {
    if (busy) return
    if (recovery) void request({ kind: 'cancel-flow', token: recovery.token })
    password = ''
    close()
  }
  function show(next: Screen) {
    error = ''
    saved.clear()
    challenge = undefined
    password = ''
    screen = next
    void focus()
  }
  function reset(step: ResetStep) {
    recovery = step
    show('reset')
  }
  async function signedIn() {
    challenge = undefined
    password = ''
    close()
    try {
      await refresh()
      await tick()
      window.scrollTo({ top: 0 })
      document.getElementById('profile-name')?.focus({ preventScroll: true })
      feedback.show('Welcome back.')
    } catch {
      feedback.show('Signed in. Refresh to see your profile.', 'warning')
    }
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    if (screen === 'email') {
      const parsed = email.safeParse(address)
      if (!parsed.success) {
        error = 'Enter a valid email address.'
        await focus()
        return
      }
      address = parsed.data
      show('password')
      return
    }
    if (screen === 'help') {
      show('password')
      return
    }
    if (!password) {
      error = 'Enter your password.'
      await focus()
      return
    }
    if (screen === 'reset' && recovery) {
      const valid = newPassword.safeParse(password)
      if (!valid.success) {
        error = valid.error.issues[0].message
        await focus()
        return
      }
      busy = true
      const result = await request({ kind: 'reset-password', token: recovery.token, password })
      busy = false
      if (!result.ok) {
        error = result.errors.password ?? result.errors.form
        return
      }
      recovery = undefined
      show('password')
      saved.show('Password updated. Sign in with your new password.')
      return
    }
    await authenticate(false)
  }
  async function authenticate(forgot: boolean) {
    if (busy) return
    saved.clear()
    busy = true
    error = ''
    const result = await request(
      forgot ? { kind: 'recover', email: address } : { kind: 'login', email: address, password }
    )
    busy = false
    if (!result.ok) {
      error = result.errors.form ?? result.errors.password ?? result.errors.email
      await focus()
      return
    }
    password = ''
    if (result.step?.kind === 'code') challenge = result.step
    else if (result.step?.kind === 'help') show('help')
    else if (!result.step) await signedIn()
  }
</script>

{#if challenge}
  <Verify initial={challenge} {reset} complete={signedIn} close={dismiss} />
{:else}
  <Dialog label="Sign in" art="ginkgo" close={dismiss}>
    <h2>{title}</h2>
    {#key screen}
      <form method="post" class="stack" novalidate onsubmit={submit}>
        {#if screen === 'email'}
          <label class="field" for="signin-email">
            <span>Email address</span>
            <input
              id="signin-email"
              type="email"
              name="email"
              bind:value={address}
              autocomplete="username"
              autocapitalize="off"
              spellcheck="false"
              placeholder="you@example.com"
              maxlength="254"
              aria-invalid={!!error}
              aria-describedby={error ? 'signin-error' : undefined}
              oninput={() => (error = '')}
            />
          </label>
          <Feedback id="signin-error" message={error} />
          <button type="submit" class="pill primary">Continue <ArrowRight size={16} /></button>
        {:else if screen === 'help'}
          <p>Before you ask the dog what you named him, have a look in your password manager.</p>
          <p class="small">
            There’s no verified recovery method available for this address. Check the spelling or try
            another email.
          </p>
          <button type="submit" class="pill primary" id="signin-help">Try my password again</button>
          <button type="button" class="link" onclick={() => show('email')}>Try another email</button>
        {:else}
          <input
            type="email"
            name="email"
            aria-label="Email address"
            value={address}
            autocomplete="username"
            readonly
            hidden
            class="sr"
            tabindex="-1"
          />
          {#if screen === 'password'}
            <button
              type="button"
              class="address"
              aria-label={'Change email, ' + address}
              disabled={busy}
              onclick={() => show('email')}
            >
              <span>{address}</span><Pencil size={14} />
            </button>
          {/if}
          <Secret
            id={'signin-' + screen}
            label={screen === 'reset' ? 'New password' : 'Password'}
            creating={screen === 'reset'}
            bind:value={password}
            {error}
            clear={() => (error = '')}
            disabled={busy}
          />
          {#if screen === 'reset'}
            <PasswordRules value={password} />
          {:else if passwordSuffix}
            <p class="small">
              For a demo account, use any password ending in <strong>{passwordSuffix}</strong>.
            </p>
          {/if}
          <Feedback tone="success" message={saved.message} />
          <button type="submit" class="pill primary" disabled={busy}
            >{busy ? 'One moment…' : screen === 'reset' ? 'Save new password' : 'Sign in'}<ArrowRight
              size={16}
            /></button
          >
          {#if screen === 'password'}
            <button type="button" class="link" disabled={busy} onclick={() => authenticate(true)}
              >Forgot password?</button
            >
          {/if}
        {/if}
      </form>
    {/key}
  </Dialog>
{/if}

<style>
  form {
    animation: step var(--motion);
  }
  .link,
  .address {
    color: var(--secondary);
    font-size: 14px;
    min-height: 34px;
  }
  .link {
    align-self: center;
  }
  .address {
    display: flex;
    align-items: center;
    gap: 12px;
    width: fit-content;
    max-width: 100%;
    text-align: left;
  }
  .address span {
    min-width: 0;
  }
  .address:hover,
  .link:hover {
    color: var(--aqua);
  }
  .primary {
    min-height: 46px;
    font-size: 14px;
  }
  .small strong {
    color: var(--text);
    font-family: var(--mono);
  }
  @keyframes step {
    from {
      opacity: 0;
      transform: translateX(6px);
    }
  }
</style>
