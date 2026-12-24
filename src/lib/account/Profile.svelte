<script lang="ts">
  import { onDestroy, untrack, tick } from 'svelte'
  import { access, contact, visibleRoles, type Identity, type Viewer, type Issues } from '../domain'
  import { artwork, cycle } from '../art'
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback } from '../ui/notifications.svelte'
  import RoleBadge from '../ui/RoleBadge.svelte'
  import Photo from '../ui/Photo.svelte'
  import Dialog from '../ui/Dialog.svelte'
  import Chevron from '../ui/Chevron.svelte'
  import Phone from '@lucide/svelte/icons/phone'
  import Password from './Password.svelte'
  import Verify from './Verify.svelte'
  import type { CodeStep } from '../domain'
  import { send, refresh } from '../client'
  import { identitySchema, issues } from '../validate'
  let { user }: { user: Viewer } = $props()
  function saved(): Identity {
    return {
      name: user.name,
      email: user.email,
      country: user.country,
      phone: user.phone,
      avatar: user.avatar
    }
  }
  const readOnly = $derived(access(user).readOnly)
  let profile = $state(untrack(saved))
  let editing = $state<'name' | 'email' | 'phone' | null>(null)
  let rotating = $state(false),
    busy = $state(false),
    flashed = $state(false),
    restricted = $state(false)
  const feedback = createFeedback()
  let challenge = $state<CodeStep>()
  async function verified() {
    challenge = undefined
    busy = true
    try {
      await refresh()
      profile = saved()
      await finishEditing()
      feedback.show('Profile saved.')
    } catch {
      errors.form = 'Contact verified. Refresh to see the changes.'
    } finally {
      busy = false
    }
  }
  let errors = $state<Issues>({})
  let flashTimer: ReturnType<typeof setTimeout>
  onDestroy(() => clearTimeout(flashTimer))
  function flash() {
    flashed = true
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (flashed = false), 670)
  }
  async function start(field: typeof editing) {
    if (busy || rotating || readOnly || editing === field) return
    if (editing && !(await save())) return
    editing = field
    errors = {}
    feedback.clear()
    await tick()
    document.getElementById('edit-' + field)?.focus()
  }
  async function finishEditing() {
    const field = editing
    editing = null
    errors = {}
    await tick()
    document.getElementById('profile-' + field)?.focus({ preventScroll: true })
  }
  function cancel() {
    profile = saved()
    finishEditing()
  }
  async function save() {
    if (!user.id || !editing || busy || rotating || readOnly || challenge) return false
    const parsed = identitySchema.safeParse(profile)
    if (!parsed.success) {
      errors = issues(parsed.error)
      return false
    }
    busy = true
    const result = await send({ kind: 'profile', accountId: user.id, profile: parsed.data })
    busy = false
    if (!result.ok) {
      errors = Object.fromEntries(
        Object.entries(result.errors).map(([k, v]) => [k.replace('profile.', ''), v])
      )
      return false
    }
    if (result.step?.kind === 'code') {
      challenge = result.step
      return false
    }
    profile = parsed.data
    await finishEditing()
    feedback.show('Profile saved.')
    return true
  }
  async function rotate(direction: number) {
    if (readOnly || busy) return
    flash()
    profile.avatar = cycle(artwork, artwork.indexOf(profile.avatar) + direction)
    if (rotating) return
    rotating = true
    feedback.clear()
    errors.form = ''
    let desired
    do {
      desired = profile.avatar
      const result = await send({ kind: 'avatar', avatar: desired })
      if (!result.ok) {
        profile.avatar = user.avatar
        errors.form = result.errors.form ?? 'Couldn’t change your picture.'
        break
      }
    } while (profile.avatar !== desired)
    rotating = false
    if (!errors.form) feedback.show('Profile image saved.')
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (
      editing &&
      !challenge &&
      !busy &&
      !rotating &&
      e.key === 'Escape' &&
      !document.querySelector('dialog[open]')
    )
      cancel()
  }}
/>
<div class="card">
  <div class="mark"><Photo art={profile.avatar} size={480} priority /></div>
  <div class="identity">
    <div class={['portrait', { flashed }]}>
      <Photo art={profile.avatar} size={480} priority />
      {#if !readOnly}
        <button aria-label="Previous profile image" onclick={() => rotate(-1)}
          ><Chevron direction="left" size={29} /></button
        >
        <button aria-label="Next profile image" onclick={() => rotate(1)}><Chevron size={29} /></button>
      {/if}
    </div>
    <div class="details">
      <div class="row">
        {#if readOnly}
          <button
            class="role-trigger"
            aria-haspopup="dialog"
            type="button"
            onclick={() => (restricted = true)}><RoleBadge kind="banned" /></button
          >
        {:else}
          {#each visibleRoles(user.roles) as role (role)}
            <RoleBadge kind={role} />
          {/each}
          <a href="/membership" class={['badge', 'tier-' + user.tier]}
            >{user.tier === 'pro' ? 'Pro' : user.tier === 'originals' ? 'Originals' : 'Free'}</a
          >
        {/if}
        <Feedback message={feedback.message} tone="success" />
      </div>
      <form
        onsubmit={(e) => {
          e.preventDefault()
          save()
        }}
        novalidate
      >
        {#if editing === 'name'}
          <h1 class="sr">{user.name}</h1>
          <input
            class="heading"
            aria-label="Display name"
            id="edit-name"
            bind:value={profile.name}
            autocomplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'profile-name-error' : undefined}
            disabled={busy}
            oninput={() => (errors.name = '')}
          />
        {:else}<h1>
            <button
              type="button"
              id="profile-name"
              aria-label={readOnly ? user.name : 'Edit display name, ' + user.name}
              disabled={readOnly}
              onclick={() => start('name')}>{user.name}</button
            >
          </h1>{/if}
        <Feedback id="profile-name-error" message={errors.name} />
        {#if editing === 'email'}<input
            id="edit-email"
            aria-label="Email"
            type="email"
            autocomplete="email"
            bind:value={profile.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'profile-email-error' : undefined}
            disabled={busy}
            oninput={() => (errors.email = '')}
          />
        {:else}<button
            type="button"
            class="editable"
            disabled={readOnly}
            id="profile-email"
            aria-label={readOnly ? user.email : 'Edit email, ' + user.email}
            onclick={() => start('email')}>{user.email}</button
          >{/if}
        <Feedback id="profile-email-error" message={errors.email} />
        {#if editing === 'phone'}
          <div class="phone">
            <input
              id="edit-phone"
              type="tel"
              placeholder="+1"
              autocomplete="tel-country-code"
              aria-label="Country code"
              bind:value={profile.country}
              aria-invalid={!!errors.country}
              aria-describedby={errors.country ? 'profile-country-error' : undefined}
              disabled={busy}
              oninput={() => (errors.country = '')}
            />
            <input
              type="tel"
              aria-label="Phone number"
              autocomplete="tel-national"
              placeholder="202 555 0146"
              bind:value={profile.phone}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'profile-phone-error' : undefined}
              disabled={busy}
              oninput={() => (errors.phone = '')}
            />
          </div>
          <Feedback id="profile-country-error" message={errors.country} />
          <Feedback id="profile-phone-error" message={errors.phone} />
        {:else}
          <div class={['phone-entry', { missing: !user.phone }]}>
            <Phone size={16} aria-hidden="true" />
            <button
              id="profile-phone"
              class="editable"
              type="button"
              disabled={readOnly}
              onclick={() => start('phone')}
              >{user.phone
                ? user.country + ' ' + user.phone
                : readOnly
                  ? 'No phone number'
                  : 'Add phone number'}</button
            >
          </div>
        {/if}
        {#if editing}
          <div class="edit-actions row">
            <button type="submit" class="pill primary" disabled={busy || rotating}
              >{busy ? 'Saving…' : 'Save'}</button
            >
            <button type="button" class="pill" disabled={busy || rotating} onclick={cancel}
              >Cancel</button
            >
          </div>
        {/if}
        <Feedback message={errors.form} />
      </form>
      {#if !readOnly && user.id}<Password accountId={user.id} />{/if}
    </div>
  </div>
</div>
{#if challenge}
  <Verify
    initial={challenge}
    complete={verified}
    close={() => {
      challenge = undefined
      cancel()
    }}
  />
{/if}
{#if restricted}
  <Dialog label="Account status" art="spider-lily" close={() => (restricted = false)}>
    <h2>Read-only access</h2>
    <p>
      The Foews team restricted this account for breaking our community guidelines. You can still read
      public stories, and your display preferences remain editable in Settings. Membership and API
      access stay paused.
    </p>
    <p>If the restriction is lifted, the account’s saved plan and API keys can be restored.</p>
    <p>
      Think we made a mistake? Send your appeal to <a class="inline-link" href={'mailto:' + contact}
        >{contact}</a
      >.
    </p>
  </Dialog>
{/if}

<style>
  .card {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    padding: clamp(28px, 5vw, 62px);
    background: var(--surface);
    border-radius: var(--radius);
    border: 1px solid var(--line);
  }
  .mark {
    position: absolute;
    right: -5%;
    inset-block: 0;
    width: 58%;
    opacity: 0.31;
    mask-image: linear-gradient(to left, #000, transparent);
    z-index: -1;
  }
  .identity {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: clamp(25px, 4vw, 48px);
  }
  .details {
    min-width: 0;
  }
  .portrait {
    position: relative;
    display: flex;
    isolation: isolate;
    overflow: hidden;
    width: clamp(135px, 15vw, 180px);
    aspect-ratio: 1;
    border-radius: 50%;
    box-shadow:
      0 0 0 1px #ffffff40,
      0 12px 40px #0005;
  }
  .portrait button {
    width: 50%;
    position: relative;
    display: grid;
    place-items: center;
    opacity: 0;
    background: #11111952;
    backdrop-filter: blur(0.5px);
    outline-offset: -6px;
  }
  .portrait button + button {
    border-left: 1px solid #ffffff3d;
  }
  @media (hover: hover) and (pointer: fine) {
    .portrait:hover button {
      opacity: 1;
    }
    .portrait button:hover {
      background: #ffffff1a;
    }
  }
  .portrait.flashed button,
  .portrait:has(:focus-visible) button {
    opacity: 1;
  }
  .portrait button:active {
    transform: none;
    background: #ffffff25;
  }
  form {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 7px;
    margin: 9px 0;
  }
  h1,
  input.heading {
    font-size: clamp(30px, 4vw, 48px);
    line-height: 1.24;
    font-weight: 625;
    letter-spacing: -0.05em;
    max-width: 100%;
  }
  h1 button,
  .editable {
    text-align: left;
    overflow-wrap: anywhere;
    max-width: 100%;
    border-radius: 8px;
    line-height: 1.3;
  }
  h1 button:disabled,
  .editable:disabled {
    opacity: 1;
  }
  .editable {
    color: var(--secondary);
    font-size: 16px;
    min-height: 30px;
  }
  h1 button:hover:not(:disabled),
  .editable:hover:not(:disabled) {
    color: var(--aqua);
  }
  .phone-entry {
    display: flex;
    align-items: center;
    gap: 9px;
    width: fit-content;
    max-width: 100%;
    padding: 0;
    color: var(--text);
    background: transparent;
    border: 0;
    border-radius: 0;
  }
  .phone-entry.missing {
    color: var(--muted);
    background: transparent;
  }
  .phone-entry:hover {
    background: transparent;
  }
  .phone-entry .editable {
    color: var(--text);
    font-size: 14px;
    min-height: 25px;
  }
  .phone-entry.missing .editable {
    color: var(--muted);
  }
  .phone-entry .editable:hover:not(:disabled) {
    color: var(--aqua);
  }
  .phone {
    display: grid;
    grid-template-columns: 78px minmax(0, 1fr);
    gap: 8px;
    width: 100%;
  }
  .edit-actions {
    margin-top: 6px;
    color: var(--muted);
  }
  input {
    padding: 4px 0;
    border-radius: 0;
    background: none;
    border: 0;
    border-bottom: 1px solid var(--aqua);
    box-shadow: none;
    font-size: 16px;
  }
  .phone:has(input:placeholder-shown) input {
    border-color: var(--line);
  }
  @media (max-width: 680px) {
    .identity {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }
    .card {
      padding: 26px 21px;
    }
    .portrait {
      width: 125px;
    }
    .mark {
      width: 86%;
      height: 220px;
      right: -16%;
    }
  }
</style>
