<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus'
  import Dialog from '../ui/Dialog.svelte'
  import { roleNames, type AdminPersona, type Role } from '../domain'
  import { send } from '../client'

  let { member, viewerId }: { member: AdminPersona; viewerId: string } = $props()
  const options: Role[] = ['admin', 'checker', 'guest', 'banned']
  let open = $state(false)
  let draft = $state<Role[]>([])
  let busy = $state(false)
  let error = $state('')

  function edit() {
    if (busy) return
    draft = [...member.roles]
    error = ''
    open = true
  }

  function toggle(role: Role, checked: boolean) {
    draft = checked ? [...draft, role] : draft.filter((item) => item !== role)
  }

  function close() {
    if (busy) return
    open = false
    draft = []
    error = ''
  }

  async function save() {
    if (busy) return
    busy = true
    error = ''
    const result = await send({ kind: 'roles', id: member.id, roles: draft })
    busy = false
    if (result.ok) close()
    else error = result.errors.form ?? 'Those roles could not be saved.'
  }
</script>

<div class="role-tools">
  {#each member.roles as role (role)}
    <button
      type="button"
      class={['badge', 'role-' + role, 'role-chip']}
      aria-label={'Edit ' + roleNames[role] + ' role for ' + member.name}
      onclick={edit}>{roleNames[role]}</button
    >
  {/each}
  <button
    class="role-add"
    type="button"
    aria-label={'Add or edit community roles for ' + member.name}
    title="Manage community roles"
    onclick={edit}
  ><Plus size={15} strokeWidth={2.2} aria-hidden="true" /></button>
</div>

{#if open}
  <Dialog label={'Community roles for ' + member.name} art="ginkgo" close={close}>
    <span class="kicker">COMMUNITY ACCESS</span>
    <h2>{member.name}</h2>
    <p class="intro">
      Choose the community titles this account should carry. Multiple titles can be combined.
    </p>
    <div class="choices">
      {#each options as role (role)}
        <label class="choice">
          <input
            type="checkbox"
            checked={draft.includes(role)}
            disabled={
              busy || (member.id === viewerId && (role === 'admin' || role === 'banned'))
            }
            onchange={(event) => toggle(role, event.currentTarget.checked)}
          />
          <span class={['badge', 'role-' + role]}>{roleNames[role]}</span>
          {#if role === 'admin'}
            <small>Manage community roles and editorial access</small>
          {:else if role === 'checker'}
            <small>Publish fact-checks and verification notes</small>
          {:else if role === 'guest'}
            <small>Read every Original without an Originals subscription</small>
          {:else}
            <small>Read-only access to the publication</small>
          {/if}
        </label>
      {/each}
    </div>
    {#if member.id === viewerId}
      <p class="guard">Your administrator access cannot be removed or disabled from your own account.</p>
    {/if}
    <p class="footnote">
      Free, Originals and Pro memberships are independent. They cannot be assigned or changed here.
    </p>
    {#if error}<div class="notice" role="alert">{error}</div>{/if}
    <div class="actions">
      <button class="pill primary" type="button" disabled={busy} onclick={save}
        >{busy ? 'Saving…' : 'Save roles'}</button
      >
      <button class="pill" type="button" disabled={busy} onclick={close}>Cancel</button>
    </div>
  </Dialog>
{/if}

<style>
  .role-tools,
  .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }
  .role-chip {
    cursor: pointer;
    transition:
      transform 0.18s var(--ease),
      filter 0.18s var(--ease);
  }
  .role-chip:hover {
    transform: translateY(-1px);
    filter: brightness(1.12);
  }
  .role-add {
    display: inline-grid;
    place-items: center;
    flex: 0 0 27px;
    width: 27px;
    height: 27px;
    border: 1px solid var(--line);
    border-radius: 50%;
    color: var(--muted);
    background: #ffffff08;
    opacity: 0;
    pointer-events: none;
    transform: scale(0.92);
    transition:
      opacity 0.16s var(--ease),
      transform 0.16s var(--ease),
      color 0.16s var(--ease),
      border-color 0.16s var(--ease),
      background 0.16s var(--ease);
  }
  .role-add:hover {
    color: var(--aqua);
    border-color: var(--hover);
    background: #ffffff12;
  }
  .intro {
    font-size: 14px;
  }
  .choices {
    display: grid;
    gap: 9px;
    margin-block: 3px;
  }
  .choice {
    display: grid;
    grid-template-columns: 19px auto 1fr;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: 13px;
    background: #ffffff05;
    cursor: pointer;
  }
  .choice input {
    appearance: auto;
    accent-color: var(--aqua);
    width: 16px;
    height: 16px;
    margin: 0;
    padding: 0;
    background: none;
    border: 0;
    box-shadow: none;
  }
  .choice small {
    color: var(--muted);
    font-size: 11px;
    text-align: right;
  }
  .guard {
    color: var(--green);
    font-size: 12px;
  }
  .footnote {
    font-size: 12px;
  }
  .actions {
    gap: 9px;
    margin-top: 15px;
  }
  @media (hover: hover) and (pointer: fine) {
    :global(.person:hover) .role-add,
    :global(.person:focus-within) .role-add {
      opacity: 1;
      pointer-events: auto;
      transform: scale(1);
    }
  }
  @media (hover: none), (pointer: coarse), (max-width: 680px) {
    .role-add {
      opacity: 1;
      pointer-events: auto;
      transform: scale(1);
    }
  }
  @media (max-width: 560px) {
    .choice {
      grid-template-columns: 19px auto;
    }
    .choice small {
      grid-column: 2;
      text-align: left;
    }
  }
</style>
