<script lang="ts">
  import { tick } from 'svelte'
  import ArrowRight from '@lucide/svelte/icons/arrow-right'
  import ArrowLeft from '@lucide/svelte/icons/arrow-left'
  import type { CodeStep, Identity, Issues, Overview } from '../domain'
  import { request } from '../client'
  import { identitySchema, issues, newPassword } from '../validate'
  import Photo from '../ui/Photo.svelte'
  import Feedback from '../ui/Feedback.svelte'
  import PortraitPicker from './PortraitPicker.svelte'
  import Secret from './Secret.svelte'
  import SignIn from './SignIn.svelte'
  import PasswordRules from './PasswordRules.svelte'
  import Verify from './Verify.svelte'

  let { created, demo }: { created: (profile: Identity) => void; demo?: Overview['demo'] } = $props()
  let profile = $state<Identity>({ name: '', email: '', country: '', phone: '', avatar: 'sakura' })
  let errors = $state<Issues>({})
  let password = $state('')
  let choosingPassword = $state(false)
  let signingIn = $state(false)
  let busy = $state(false)
  let challenge = $state<CodeStep>()
  let form: HTMLFormElement

  function clear(field: string) {
    errors[field] = ''
    errors.form = ''
  }
  async function focus(id = '') {
    await tick()
    const field = id
      ? document.getElementById(id)
      : form?.querySelector<HTMLElement>('[aria-invalid="true"]')
    field?.focus()
  }
  function edit() {
    choosingPassword = false
    password = ''
    errors = {}
    void focus('join-name')
  }
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy || challenge) return
    errors = {}
    const identity = identitySchema.safeParse(profile)
    if (!identity.success) {
      errors = issues(identity.error)
      choosingPassword = false
      await focus()
      return
    }
    profile = identity.data
    if (!choosingPassword) {
      choosingPassword = true
      await focus('join-password')
      return
    }
    const valid = newPassword.safeParse(password)
    if (!valid.success) {
      errors.password = valid.error.issues[0].message
      await focus()
      return
    }
    busy = true
    const response = await request({ kind: 'register', profile: identity.data, password })
    busy = false
    if (!response.ok) {
      errors = Object.fromEntries(
        Object.entries(response.errors).map(([field, text]) => [field.replace('profile.', ''), text])
      )
      if (Object.keys(response.errors).some((k) => k.startsWith('profile.'))) {
        choosingPassword = false
        password = ''
      }
      await focus()
      return
    }
    if (response.step?.kind === 'code') {
      password = ''
      challenge = response.step
    }
  }
  function signIn() {
    password = ''
    signingIn = true
  }
</script>

<div class="enroll">
  <div class="card">
    <div class="portrait">
      {#key profile.avatar}<div class="watermark"><Photo art={profile.avatar} priority /></div>{/key}
      <PortraitPicker bind:value={profile.avatar} disabled={busy} />
      <div class="byline">
        <strong>{profile.name.trim() || 'Your byline'}</strong>
        <span class="small"
          >{profile.name.trim() ? 'Your name on every story' : 'Choose a profile picture'}</span
        >
      </div>
    </div>
    <form method="post" class="stack" bind:this={form} onsubmit={submit} novalidate>
      <div class="progress">
        <span class="kicker"
          >{choosingPassword ? '02 / 02' : '01 / 02'} &nbsp; {choosingPassword
            ? 'Password'
            : 'Profile'}</span
        >
        <span class="steps" aria-hidden="true"><i></i><i class:active={choosingPassword}></i></span>
      </div>
      {#key choosingPassword}
        <div class="stage stack">
          {#if choosingPassword}
            <h1 tabindex="-1">Choose a password</h1>
            <p>
              We’ll verify your email{profile.phone ? ' and phone' : ''} before creating your profile.
            </p>
            <input
              type="email"
              name="email"
              autocomplete="username"
              aria-label="Email address"
              value={profile.email}
              readonly
              hidden
              tabindex="-1"
              class="sr"
            />
            <Secret
              id="join-password"
              label="New password"
              bind:value={password}
              error={errors.password}
              clear={() => clear('password')}
              creating
              disabled={busy}
            />
            <PasswordRules value={password} />
          {:else}
            <h1 tabindex="-1">Join Foews</h1>
            <div class="field">
              <label for="join-name">Display name</label>
              <input
                id="join-name"
                name="name"
                autocomplete="name"
                bind:value={profile.name}
                placeholder="Your name"
                maxlength="72"
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'join-name-error' : undefined}
                oninput={() => clear('name')}
              />
              <Feedback message={errors.name} id="join-name-error" />
            </div>
            <div class="field">
              <label for="join-email">Email address</label>
              <input
                id="join-email"
                name="email"
                type="email"
                autocomplete="username"
                autocapitalize="off"
                spellcheck="false"
                maxlength="254"
                bind:value={profile.email}
                placeholder="you@example.com"
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'join-email-error' : undefined}
                oninput={() => clear('email')}
              />
              <Feedback message={errors.email} id="join-email-error" />
            </div>
            <div class="field">
              <label for="join-phone">Phone number <span>Optional</span></label>
              <div class="phone">
                <input
                  type="tel"
                  inputmode="tel"
                  name="country"
                  aria-label="Country code"
                  placeholder="+1"
                  autocomplete="tel-country-code"
                  bind:value={profile.country}
                  aria-invalid={!!errors.country}
                  aria-describedby={errors.country ? 'join-country-error' : undefined}
                  oninput={() => clear('country')}
                />
                <input
                  id="join-phone"
                  name="phone"
                  type="tel"
                  placeholder="202 555 0146"
                  aria-label="Phone number"
                  autocomplete="tel-national"
                  bind:value={profile.phone}
                  aria-invalid={!!errors.phone}
                  aria-describedby={errors.phone ? 'join-phone-error' : undefined}
                  oninput={() => clear('phone')}
                />
              </div>
              <Feedback message={errors.country} id="join-country-error" />
              <Feedback message={errors.phone} id="join-phone-error" />
            </div>
          {/if}
          <Feedback message={errors.form} />
          <div class="controls">
            {#if choosingPassword}<button type="button" class="pill" disabled={busy} onclick={edit}
                ><ArrowLeft size={16} />Back</button
              >{/if}
            <button type="submit" class="pill primary" disabled={busy}>
              {busy ? 'One moment…' : choosingPassword ? 'Create account' : 'Continue'}<ArrowRight
                size={16}
              />
            </button>
          </div>
          {#if demo}<p class="note">This is a demo. Use sample details and a test password.</p>{/if}
        </div>
      {/key}
    </form>
  </div>
  <div class="existing row">
    <span>Already have an account?</span>
    <button class="pill" type="button" aria-haspopup="dialog" disabled={busy} onclick={signIn}
      >Sign in <ArrowRight size={15} /></button
    >
  </div>
</div>

{#if signingIn}
  <SignIn passwordSuffix={demo?.passwordSuffix} close={() => (signingIn = false)} />
{:else if challenge}
  <Verify
    initial={challenge}
    close={() => {
      challenge = undefined
      void focus('join-password')
    }}
    complete={() => created(profile)}
  />
{/if}

<style>
  .enroll {
    width: min(882px, 100%);
    margin-inline: auto;
  }
  .card {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 1.15fr);
    isolation: isolate;
    overflow: hidden;
    position: relative;
    border-radius: calc(var(--radius) + 6px);
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 20px 70px #0002;
  }
  .portrait {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    gap: 26px;
    padding: 38px 24px;
    min-width: 0;
  }
  .watermark {
    position: absolute;
    inset: 0 -16% 0 0;
    z-index: -1;
    opacity: 0.5;
    mask-image: linear-gradient(to right, #000 5%, #0007 60%, transparent);
    animation: appear var(--emphasis);
  }
  .portrait:after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: -1;
    background: radial-gradient(closest-side, #0c0d10ab, transparent);
  }
  .byline {
    width: 100%;
    display: grid;
    gap: 6px;
    justify-items: center;
    text-shadow: 0 1px 14px #000;
  }
  .byline strong {
    font-size: clamp(22px, 2.4vw, 29px);
    line-height: 1.16;
    letter-spacing: -0.04em;
  }
  .byline span {
    color: var(--secondary);
  }
  form {
    position: relative;
    justify-content: center;
    padding: clamp(28px, 4vw, 46px) clamp(28px, 4.5vw, 56px) clamp(24px, 3.8vw, 42px)
      clamp(20px, 3vw, 34px);
    min-height: 545px;
  }
  .progress {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .kicker {
    color: var(--rose);
  }
  .steps {
    display: flex;
    gap: 5px;
  }
  .steps i {
    width: 23px;
    height: 4px;
    border-radius: 4px;
    background: var(--hover);
    transition: background-color var(--motion);
  }
  .steps i:first-child,
  .steps .active {
    background: var(--rose);
  }
  .stage {
    animation: stage var(--emphasis);
  }
  h1 {
    font-size: clamp(33px, 3.7vw, 46px);
    margin-bottom: 5px;
    line-height: 1.08;
    outline: none;
  }
  label {
    font-size: 13px;
    font-weight: 510;
    color: var(--secondary);
  }
  label span {
    font-weight: 400;
    color: var(--quiet);
    margin-left: 5px;
    font-size: 12px;
  }
  .phone {
    display: grid;
    grid-template-columns: 84px minmax(0, 1fr);
    gap: 10px;
  }
  .controls {
    display: flex;
    gap: 10px;
    margin-top: 3px;
  }
  .controls button {
    min-height: 47px;
    font-size: 14px;
  }
  .primary {
    flex: 1;
  }
  .note {
    font-size: 12px;
    text-align: center;
    line-height: 1.5;
  }
  .existing {
    justify-content: center;
    margin-top: 23px;
    color: var(--muted);
    gap: 14px;
    font-size: 14px;
  }
  .existing button:hover {
    color: var(--rose);
  }
  @keyframes stage {
    from {
      opacity: 0;
      transform: translateY(7px);
    }
  }
  @keyframes appear {
    from {
      opacity: 0.15;
    }
  }
  @media (max-width: 700px) {
    .enroll {
      width: min(470px, 100%);
    }
    .card {
      grid-template-columns: minmax(0, 1fr);
    }
    .watermark {
      inset: 0 0 -45%;
      mask-image: linear-gradient(#000, #0007 60%, transparent);
    }
    .portrait {
      padding: 21px 12px 12px;
    }
    .byline {
      display: none;
    }
    form {
      padding: 10px clamp(19px, 5vw, 30px) 23px;
      min-height: auto;
      gap: 9px;
    }
    .stage {
      gap: 12px;
    }
    .field {
      gap: 6px;
    }
    h1 {
      font-size: 32px;
      margin-bottom: 3px;
    }
    input {
      padding: 10px 12px;
    }
    .existing {
      font-size: 13px;
      gap: 8px;
      margin-top: 16px;
    }
    .controls button {
      padding-inline: 13px;
    }
  }
  @media (max-width: 365px) {
    .existing button {
      padding-inline: 12px;
    }
    .controls button {
      font-size: 13px;
      padding-inline: 11px;
    }
    .phone {
      grid-template-columns: 72px minmax(0, 1fr);
    }
  }
</style>
