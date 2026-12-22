<script lang="ts">
  import { onDestroy, untrack, tick } from 'svelte'
  import { access, contact, plans, roleNames, type Identity, type Viewer, type Issues } from '../domain'
  import { artwork, cycle } from '../art'
  import Photo from '../ui/Photo.svelte'
  import Dialog from '../ui/Dialog.svelte'
  import Chevron from '../ui/Chevron.svelte'
  import Password from './Password.svelte'
  import { send } from '../client'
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
  let errors = $state<Issues>({}),
    message = $state('')
  let noticeTimer: ReturnType<typeof setTimeout>, flashTimer: ReturnType<typeof setTimeout>
  onDestroy(() => {
    clearTimeout(noticeTimer)
    clearTimeout(flashTimer)
  })
  function flash() {
    flashed = true
    clearTimeout(flashTimer)
    flashTimer = setTimeout(() => (flashed = false), 670)
  }
  function savedMessage() {
    message = 'Saved'
    clearTimeout(noticeTimer)
    noticeTimer = setTimeout(() => (message = ''), 1800)
  }
  async function start(field: typeof editing) {
    if (busy || rotating || readOnly || editing === field) return
    if (editing && !(await save())) return
    editing = field
    errors = {}
    message = ''
    await tick()
    document.getElementById('edit-' + field)?.focus()
  }
  function cancel() {
    editing = null
    errors = {}
    profile = saved()
  }
  async function save() {
    if (busy || rotating || readOnly) return false
    const parsed = identitySchema.safeParse(profile)
    if (!parsed.success) {
      errors = issues(parsed.error)
      return false
    }
    busy = true
    const result = await send({ kind: 'profile', profile: parsed.data })
    busy = false
    if (!result.ok) {
      errors = Object.fromEntries(
        Object.entries(result.errors).map(([k, v]) => [k.replace('profile.', ''), v])
      )
      return false
    }
    errors = {}
    editing = null
    profile = parsed.data
    savedMessage()
    return true
  }
  async function rotate(direction: number) {
    if (readOnly || busy) return
    flash()
    profile.avatar = cycle(artwork, artwork.indexOf(profile.avatar) + direction)
    if (rotating) return
    rotating = true
    message = ''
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
    if (!errors.form) savedMessage()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (editing && !busy && !rotating && e.key === 'Escape') cancel()
  }}
/>
<div class="card">
  <div class="mark"><Photo art={profile.avatar} size={480} priority crossfade /></div>
  <div class="identity">
    <div class={['portrait', { flashed }]}>
      <Photo art={profile.avatar} size={480} priority crossfade />
      {#if !readOnly}
        <button aria-label="Previous profile image" onclick={() => rotate(-1)}
          ><Chevron direction="left" size={29} /></button
        >
        <button aria-label="Next profile image" onclick={() => rotate(1)}><Chevron size={29} /></button>
      {/if}
    </div>
    <div class="details">
      <div class="row">
        {#each user.roles as role (role)}
          {#if role === 'banned'}<button class="badge danger" onclick={() => (restricted = true)}
              >Banned</button
            >
          {:else}<span class={['badge', { guest: role === 'guest' }]}>{roleNames[role]}</span>{/if}
        {/each}
        {#if !readOnly}<a href="/membership" class="badge"
            >{user.tier === 'free' ? 'Free' : plans[user.tier].name}</a
          >{/if}
        <span class="good small" role="status">{message}</span>
      </div>
      <form
        onsubmit={(e) => {
          e.preventDefault()
          save()
        }}
        novalidate
      >
        {#if editing === 'name'}
          <input
            class="heading"
            aria-label="Display name"
            id="edit-name"
            bind:value={profile.name}
            autocomplete="name"
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? 'name-error' : undefined}
            oninput={() => (errors.name = '')}
          />
        {:else}<h1>
            <button
              type="button"
              aria-label={'Edit display name, ' + user.name}
              disabled={readOnly}
              onclick={() => start('name')}>{user.name}</button
            >
          </h1>{/if}
        {#if errors.name}<span class="error" id="name-error">{errors.name}</span>{/if}
        {#if editing === 'email'}<input
            id="edit-email"
            aria-label="Email"
            type="email"
            autocomplete="email"
            bind:value={profile.email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? 'email-error' : undefined}
            oninput={() => (errors.email = '')}
          />
        {:else}<button
            type="button"
            class="editable"
            disabled={readOnly}
            aria-label={'Edit email, ' + user.email}
            onclick={() => start('email')}>{user.email}</button
          >{/if}
        {#if errors.email}<span class="error" id="email-error">{errors.email}</span>{/if}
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
              aria-describedby={errors.country ? 'country-error' : undefined}
              oninput={() => (errors.country = '')}
            />
            <input
              type="tel"
              aria-label="Phone number"
              autocomplete="tel-national"
              placeholder="202 555 0146"
              bind:value={profile.phone}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'phone-error' : undefined}
              oninput={() => (errors.phone = '')}
            />
          </div>
          {#if errors.country}<span class="error" id="country-error">{errors.country}</span>{/if}
          {#if errors.phone}<span class="error" id="phone-error">{errors.phone}</span>{/if}
        {:else}
          <button
            class={['editable', { missing: !user.phone }]}
            type="button"
            disabled={readOnly}
            onclick={() => start('phone')}
            >{user.phone
              ? user.country + ' ' + user.phone
              : readOnly
                ? 'No phone number'
                : 'Add phone number'}</button
          >
        {/if}
        {#if editing}
          <div class="row save appear">
            <button type="submit" class="pill primary" disabled={busy || rotating}>Save</button><button
              type="button"
              class="pill"
              onclick={cancel}
              disabled={busy || rotating}>Cancel</button
            >
          </div>
        {/if}
        {#if errors.form}<div class="notice" role="alert">{errors.form}</div>{/if}
      </form>
      {#if !readOnly}<Password />{/if}
    </div>
  </div>
</div>
{#if restricted}
  <Dialog label="Account status" art="spider-lily" close={() => (restricted = false)}>
    <h2>Read-only access</h2>
    <p>
      The Foews team restricted this account for breaking our community guidelines. You can still read
      stories.
    </p>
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
    background: #16171d;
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
  button:disabled {
    opacity: 1;
  }
  .editable {
    color: #dcdee7;
    font-size: 16px;
    min-height: 30px;
  }
  h1 button:hover:not(:disabled),
  .editable:hover:not(:disabled) {
    color: var(--aqua);
  }
  .editable.missing {
    color: var(--mustard);
    border-bottom: 1px dashed #e2b54b8f;
    border-radius: 0;
    font-size: 14px;
  }
  .phone {
    display: grid;
    grid-template-columns: 78px minmax(0, 1fr);
    gap: 8px;
    width: 100%;
  }
  .save {
    margin-top: 9px;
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
    border-color: var(--mustard);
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
