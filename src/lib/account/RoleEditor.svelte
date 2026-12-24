<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus'
  import Lock from '@lucide/svelte/icons/lock-keyhole'
  import Dialog from '../ui/Dialog.svelte'
  import RoleBadge from '../ui/RoleBadge.svelte'
  import Feedback from '../ui/Feedback.svelte'
  import { roleNames, roleOptions, visibleRoles, type AdminPersona, type Role } from '../domain'
  import { getPageFeedback } from '../ui/notifications.svelte'
  import { send } from '../client'

  let { member, viewerId }: { member: AdminPersona; viewerId: string } = $props()
  const feedback = getPageFeedback()
  const roles = $derived(visibleRoles(member.roles))
  const self = $derived(member.id === viewerId)
  let addButton = $state<HTMLButtonElement>()
  let open = $state(false)
  let draft = $state<Role[]>([])
  let busy = $state(false)
  let error = $state('')

  function edit() {
    draft = [...member.roles]
    error = ''
    open = true
  }

  function close() {
    if (!busy) open = false
  }

  async function save() {
    if (busy) return
    busy = true
    error = ''
    const result = await send({ kind: 'roles', id: member.id, roles: draft })
    busy = false
    if (result.ok) {
      close()
      feedback.show('Roles saved for ' + member.name + '.')
    } else error = result.errors.form ?? 'We couldn’t save these roles. Try again.'
  }
</script>

<div class="role-tools">
  {#each roles as role (role)}
    <button
      type="button"
      class="role-trigger"
      aria-label={'Edit ' + roleNames[role] + ' role for ' + member.name}
      aria-haspopup="dialog"
      onclick={edit}
    >
      <RoleBadge kind={role} variant="responsive" />
    </button>
  {/each}
  <button
    bind:this={addButton}
    class="role-add"
    type="button"
    aria-label={'Add or edit community roles for ' + member.name}
    aria-haspopup="dialog"
    title="Edit roles"
    onclick={edit}><Plus size={16} aria-hidden="true" /></button
  >
</div>

{#if open}
  <Dialog label={'Community roles for ' + member.name} art="ginkgo" fallbackFocus={addButton} {close}>
    <h2>{member.name}</h2>
    <p class="small">
      {self
        ? 'Manage your additional roles.'
        : 'Select one or more roles, or clear them all for reader access.'}
    </p>
    <div class="choices">
      {#each roleOptions as role (role)}
        {@const locked = self && (role === 'admin' || role === 'banned')}
        <label class={['role-choice', 'role-' + role]}>
          <RoleBadge kind={role} />
          {#if locked}<Lock size={14} aria-hidden="true" />{/if}
          <input
            type="checkbox"
            value={role}
            bind:group={draft}
            disabled={busy || locked}
            aria-label={roleNames[role]}
            onchange={() => (error = '')}
          />
        </label>
      {/each}
    </div>
    {#if self}
      <p class="small">You can’t remove your own administrator role or ban yourself.</p>
    {:else if draft.includes('banned')}
      <p class="small">
        A ban pauses other roles, membership and API keys. Lifting it restores access.
      </p>
    {:else}
      <p class="small">Memberships are managed separately.</p>
    {/if}
    <Feedback message={error} tone="error" />
    <div class="row">
      <button class="pill primary" type="button" disabled={busy} onclick={save}
        >{busy ? 'Saving…' : 'Save roles'}</button
      >
      <button class="pill" type="button" disabled={busy} onclick={close}>Cancel</button>
    </div>
  </Dialog>
{/if}

<style>
  .role-tools {
    display: flex;
    align-items: center;
    flex: none;
    gap: 6px;
  }
  .role-add {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--muted);
    background: #ffffff06;
    border: 1px solid var(--line);
  }
  .role-add:is(:hover, :focus-visible) {
    color: var(--aqua);
    border-color: var(--hover);
    background: #ffffff12;
  }
  .choices {
    display: grid;
    gap: 8px;
  }
  .role-choice {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 9px 15px 9px 10px;
    border-radius: 16px;
    border: 1px solid var(--line);
    background: color-mix(in srgb, var(--surface) 88%, transparent);
    color: var(--muted);
    cursor: pointer;
    transition:
      background-color var(--quick),
      border-color var(--quick);
  }
  .role-choice:has(:checked) {
    background-color: color-mix(in srgb, var(--role-color) 7%, var(--surface));
    border-color: color-mix(in srgb, var(--role-color) 38%, transparent);
  }
  .role-choice:has(:disabled) {
    cursor: default;
  }
  .role-choice:not(:has(:disabled)):is(:hover, :focus-within) {
    border-color: color-mix(in srgb, var(--role-color) 63%, transparent);
  }
  .role-choice :global(.role-badge) {
    margin-right: auto;
  }
  input {
    appearance: none;
    display: grid;
    place-items: center;
    width: 19px;
    height: 19px;
    margin: 0;
    padding: 0;
    border: 1px solid color-mix(in srgb, var(--role-color) 67%, transparent);
    border-radius: 6px;
    background: var(--page);
    box-shadow: none;
    cursor: inherit;
  }
  input:checked {
    background: var(--role-color);
    border-color: var(--role-color);
  }
  input::after {
    content: '';
    width: 4px;
    height: 8px;
    border: solid var(--page);
    border-width: 0 2px 2px 0;
    opacity: 0;
    transform: translateY(-1px) rotate(45deg) scale(0.7);
    transition:
      opacity var(--quick),
      transform var(--quick);
  }
  input:checked::after {
    opacity: 1;
    transform: translateY(-1px) rotate(45deg) scale(1);
  }
  input:focus-visible {
    outline: 2px solid var(--role-color);
    outline-offset: 3px;
  }
  @media (max-width: 600px), (pointer: coarse) {
    .role-tools {
      gap: 5px;
    }
    .role-add {
      width: var(--person-size);
      height: var(--person-size);
    }
    .role-trigger,
    .role-add {
      position: relative;
    }
    .role-trigger::after,
    .role-add::after {
      content: '';
      position: absolute;
      inset: -2.5px;
      border-radius: inherit;
    }
  }
  @media (forced-colors: active) {
    input {
      appearance: auto;
    }
    input::after {
      content: none;
    }
  }
</style>
