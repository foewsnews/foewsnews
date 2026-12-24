<script lang="ts">
  import { visibleRoles } from '$lib/domain'
  import { send } from '$lib/client'
  import Switch from '$lib/ui/Switch.svelte'
  import RoleBadge from '$lib/ui/RoleBadge.svelte'
  import { getPageFeedback } from '$lib/ui/notifications.svelte'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Chevron from '$lib/ui/Chevron.svelte'
  import UserRound from '@lucide/svelte/icons/user-round'
  import Check from '@lucide/svelte/icons/check'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const user = $derived(data.viewer)
  const feedback = getPageFeedback()
  let busy = $state(false),
    open = $state(false)
  async function save(change: { compact?: boolean; excerpts?: boolean }) {
    if (busy) return
    busy = true
    const response = await send({
      kind: 'settings',
      compact: user.compact,
      excerpts: user.excerpts,
      ...change
    })
    if (response.ok) feedback.show('Preferences saved.')
    else feedback.show(response.errors.form, 'error')
    busy = false
  }
  async function switchTo(id: string | null) {
    if (busy) return
    busy = true
    const response = await send({ kind: 'switch', id })
    busy = false
    if (response.ok) {
      open = false
      feedback.show(user.id ? 'Now viewing as ' + user.name + '.' : 'You’re signed out.')
    } else feedback.show(response.errors.form, 'error')
  }
</script>

<svelte:head><title>Settings • Foews</title></svelte:head>
<div class="narrow stack">
  <h1 class="section">Settings</h1>
  <div class="panel stack">
    <div class="between">
      <div>
        <h2>Article excerpts</h2>
        <p>Show a short summary below each headline.</p>
      </div>
      <Switch
        label="Article excerpts"
        checked={user.excerpts}
        change={(excerpts) => save({ excerpts })}
        disabled={busy}
      />
    </div>
    <hr />
    <div class="between">
      <div>
        <h2>Compact capsules</h2>
        <p>Fit more stories on screen.</p>
      </div>
      <Switch
        label="Compact capsules"
        checked={user.compact}
        change={(compact) => save({ compact })}
        disabled={busy}
      />
    </div>
  </div>
  <a href="/account" class="panel between"
    ><div class="row">
      {#if user.id}<Avatar art={user.avatar} size="person" /><strong>{user.name}</strong
        >{:else}<UserRound size={20} /><strong>Sign in or create an account</strong>{/if}
    </div>
    <Chevron /></a
  >
  {#if data.personas}
    <div class="panel stack">
      <button class="between" aria-expanded={open} onclick={() => (open = !open)}
        ><strong>Switch account</strong><Chevron direction={open ? 'up' : 'down'} /></button
      >
      {#if open}
        <div class="people">
          <button
            class="person between"
            disabled={busy}
            aria-pressed={user.id === null}
            onclick={() => switchTo(null)}
          >
            <span class="name"
              >Signed out {#if !user.id}<Check size={16} aria-hidden="true" />{/if}</span
            >
            <span class="role-dots" aria-hidden="true"
              ><RoleBadge kind="anonymous" variant="circle" /></span
            >
          </button>
          {#each data.personas as profile (profile.id)}
            <button
              class="person between"
              disabled={busy}
              aria-pressed={profile.id === user.id}
              onclick={() => switchTo(profile.id)}
            >
              <span class="name"
                >{profile.name}
                {#if profile.id === user.id}<Check size={16} aria-hidden="true" />{/if}
              </span>
              <span class="role-dots">
                {#if profile.roles === null}
                  <RoleBadge kind="private" variant="circle" />
                {:else}
                  {#each visibleRoles(profile.roles) as role (role)}
                    <RoleBadge kind={role} variant="circle" />
                  {:else}
                    <RoleBadge kind="reader" variant="circle" />
                  {/each}
                {/if}
              </span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .people {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }
  .person {
    transition: color var(--quick);
    padding: 10px 0;
    text-align: left;
    border-top: 1px solid var(--line);
  }
  .name,
  .role-dots {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .name {
    min-width: 0;
  }
  .role-dots {
    flex: none;
    gap: 5px;
  }
  button:hover,
  .person[aria-pressed='true'],
  a:hover {
    color: var(--aqua);
  }
  h2 {
    font-size: 18px;
  }
  p {
    font-size: 14px;
    margin-top: 5px;
  }
  hr {
    margin-block: 5px;
  }
</style>
