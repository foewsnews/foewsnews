<script lang="ts">
  import Plus from '@lucide/svelte/icons/plus'
  import Dialog from '../ui/Dialog.svelte'
  import { roleNames, type AdminPersona, type Role } from '../domain'
  import { send } from '../client'

  let { member, viewerId }: { member: AdminPersona; viewerId: string } = $props()
  const options: Role[] = ['admin', 'checker', 'guest', 'banned']
  const visibleRoles = $derived(
    member.roles.includes('banned') ? (['banned'] satisfies Role[]) : member.roles
  )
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

<div class="role-tools" class:has-roles={visibleRoles.length > 0}>
  {#each visibleRoles as role (role)}
    <button
      type="button"
      class={['badge', 'role-' + role, 'role-chip']}
      aria-label={'Edit ' + roleNames[role] + ' role for ' + member.name}
      onclick={edit}>{roleNames[role]}</button
    >
  {/each}
  {#if visibleRoles.length}
    <span
      class="role-dots"
      role="img"
      aria-label={'Community titles: ' + visibleRoles.map((role) => roleNames[role]).join(', ')}
    >
      {#each visibleRoles as role (role)}
        <span class={['role-dot', 'dot-' + role]} title={roleNames[role]}></span>
      {/each}
    </span>
  {/if}
  <button
    class="role-add"
    type="button"
    aria-label={'Add or edit community roles for ' + member.name}
    title="Edit titles"
    onclick={edit}
  ><Plus size={15} strokeWidth={2.2} aria-hidden="true" /></button>
</div>

{#if open}
  <Dialog label={'Community roles for ' + member.name} art="ginkgo" close={close}>
    <h2>{member.name}</h2>
    <p class="intro">
      Choose the community titles this account should carry. Multiple titles can be combined.
    </p>
    <div class="choices">
      {#each options as role (role)}
        <label class={['choice', 'role-' + role, { selected: draft.includes(role) }]}>
          <input
            type="checkbox"
            checked={draft.includes(role)}
            disabled={
              busy || (member.id === viewerId && (role === 'admin' || role === 'banned'))
            }
            aria-label={roleNames[role]}
            onchange={(event) => toggle(role, event.currentTarget.checked)}
          />
          <span class="choice-label">{roleNames[role]}</span>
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
      <button class="pill primary save" type="button" disabled={busy} onclick={save}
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
  .role-dots {
    display: none;
    align-items: center;
    gap: 5px;
    flex: none;
    padding-inline: 2px;
  }
  .role-dot {
    width: 10px;
    height: 10px;
    flex: 0 0 10px;
    border-radius: 50%;
    box-shadow: 0 0 0 2px #ffffff10;
  }
  .dot-admin { background: #81b8ff; }
  .dot-checker { background: #73e6b1; }
  .dot-guest { background: #e2b54b; }
  .dot-banned { background: #ff898d; }
  .role-chip:hover {
    transform: translateY(-1px);
    filter: brightness(1.12);
  }
  .role-add {
    display: inline-grid;
    place-items: center;
    width: 0;
    height: 27px;
    flex: 0 0 0;
    overflow: hidden;
    padding: 0;
    border: 0;
    border-radius: 50%;
    color: var(--muted);
    background: #ffffff08;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    transform: scale(0.9);
    transition:
      width 0.18s var(--ease),
      flex-basis 0.18s var(--ease),
      opacity 0.16s var(--ease),
      transform 0.16s var(--ease),
      color 0.16s var(--ease),
      border-color 0.16s var(--ease),
      background 0.16s var(--ease);
  }
  .role-tools.has-roles .role-add {
    margin-left: -6px;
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
    --role-color: #ffffff;
    display: grid;
    grid-template-columns: 19px 1fr;
    align-items: center;
    gap: 11px;
    min-height: 48px;
    padding: 11px 14px;
    border: 1px solid color-mix(in srgb, var(--role-color) 24%, transparent);
    border-radius: 13px;
    background: color-mix(in srgb, var(--role-color) 8%, #17181d);
    cursor: pointer;
    transition:
      background 0.18s var(--ease),
      border-color 0.18s var(--ease),
      transform 0.18s var(--ease),
      box-shadow 0.18s var(--ease);
  }
  .choice.role-admin {
    --role-color: #81b8ff;
  }
  .choice.role-checker {
    --role-color: #73e6b1;
  }
  .choice.role-guest {
    --role-color: #e2b54b;
  }
  .choice.role-banned {
    --role-color: #ff898d;
  }
  .choice:hover {
    border-color: color-mix(in srgb, var(--role-color) 58%, transparent);
    background: color-mix(in srgb, var(--role-color) 13%, #17181d);
  }
  .choice.selected {
    border-color: color-mix(in srgb, var(--role-color) 67%, transparent);
    background: color-mix(in srgb, var(--role-color) 19%, #17181d);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--role-color) 14%, transparent);
  }
  .choice input {
    appearance: none;
    display: grid;
    place-items: center;
    position: relative;
    width: 18px;
    height: 18px;
    margin: 0;
    padding: 0;
    border: 1.5px solid color-mix(in srgb, var(--role-color) 72%, transparent);
    border-radius: 5px;
    background: #0c0d1080;
    box-shadow: none;
    cursor: pointer;
  }
  .choice input::after {
    content: '';
    width: 5px;
    height: 9px;
    border: solid var(--role-color);
    border-width: 0 2px 2px 0;
    opacity: 0;
    transform: translateY(-1px) rotate(45deg) scale(0.7);
    transition:
      opacity 0.14s var(--ease),
      transform 0.14s var(--ease);
  }
  .choice input:checked::after {
    opacity: 1;
    transform: translateY(-1px) rotate(45deg) scale(1);
  }
  .choice input:focus-visible {
    outline: 2px solid var(--role-color);
    outline-offset: 3px;
  }
  .choice input:disabled {
    cursor: not-allowed;
    opacity: 0.55;
  }
  .choice-label {
    color: var(--role-color);
    font-size: 14px;
    font-weight: 620;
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
  .actions .pill.primary.save:hover:not(:disabled) {
    color: #121319;
    background: #ffffff;
    border-color: #ffffff;
    box-shadow: 0 4px 18px #ffffff18;
  }
  @media (hover: hover) and (pointer: fine) {
    :global(.person:hover) .role-add,
    :global(.person:focus-within) .role-add {
      width: 27px;
      flex-basis: 27px;
      border: 1px solid var(--line);
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: scale(1);
    }
  }
  @media (hover: none), (pointer: coarse), (max-width: 680px) {
    .role-add {
      width: 27px;
      flex-basis: 27px;
      border: 1px solid var(--line);
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      transform: scale(1);
    }
  }
  @media (max-width: 560px) {
    .role-chip {
      display: none;
    }
    .role-dots {
      display: inline-flex;
    }
    .role-tools.has-roles .role-add {
      margin-left: 0;
    }
  }
</style>
