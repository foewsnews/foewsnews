<script lang="ts">
  import { unfold } from '$lib/ui/motion'
  import { access } from '$lib/domain'
  import { send } from '$lib/client'
  import Switch from '$lib/ui/Switch.svelte'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Chevron from '$lib/ui/Chevron.svelte'
  import Check from '@lucide/svelte/icons/check'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const user = $derived(data.viewer)
  const readOnly = $derived(access(user).readOnly)
  let busy = $state(false),
    message = $state(''),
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
    message = response.ok ? '' : response.errors.form
    busy = false
  }
  async function switchTo(id: string) {
    if (busy) return
    busy = true
    const response = await send({ kind: 'switch', id })
    message = response.ok ? '' : response.errors.form
    busy = false
    if (response.ok) open = false
  }
</script>

<svelte:head><title>Settings • Foews</title></svelte:head>
<div class="narrow stack">
  <h1 class="section">Settings</h1>
  <div class="panel stack">
    <div class="between">
      <div>
        <h3>Article excerpts</h3>
        <p>Show a short summary below each headline.</p>
      </div>
      <Switch
        label="Article excerpts"
        checked={user.excerpts}
        change={(excerpts) => save({ excerpts })}
        disabled={readOnly || busy}
      />
    </div>
    <hr />
    <div class="between">
      <div>
        <h3>Compact capsules</h3>
        <p>Fit more stories on screen.</p>
      </div>
      <Switch
        label="Compact capsules"
        checked={user.compact}
        change={(compact) => save({ compact })}
        disabled={readOnly || busy}
      />
    </div>
  </div>
  <a href="/account" class="panel between"
    ><div class="row"><Avatar art={user.avatar} size={36} /><strong>{user.name}</strong></div>
    <Chevron /></a
  >
  <div class="panel stack">
    <button class="between" aria-expanded={open} onclick={() => (open = !open)}
      ><strong>Switch account</strong><Chevron direction={open ? 'up' : 'down'} /></button
    >
    {#if open}
      <div class="stack tight" transition:unfold>
        {#each data.personas as profile (profile.id)}
          <button
            class="person between"
            disabled={busy}
            aria-pressed={profile.id === user.id}
            onclick={() => switchTo(profile.id)}
            ><span>{profile.name}</span><span class="row small dim"
              >{profile.label}{#if profile.id === user.id}<Check size={16} />{/if}</span
            ></button
          >
        {/each}
      </div>
    {/if}
  </div>
  {#if message}<p class="notice" role="alert">{message}</p>{/if}
</div>

<style>
  .person {
    padding: 9px 0;
    text-align: left;
    border-top: 1px solid var(--line);
  }
  button:hover,
  .person[aria-pressed='true'],
  a:hover {
    color: var(--aqua);
  }
  p {
    font-size: 14px;
    margin-top: 5px;
  }
  hr {
    margin-block: 5px;
  }
</style>
