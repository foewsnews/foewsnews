<script lang="ts">
  import Dialog from '../ui/Dialog.svelte'
  import { roleNames, type AdminPersona, type Role } from '../domain'
  import { send } from '../client'

  let { members, viewerId }: { members: AdminPersona[]; viewerId: string } = $props()
  const options: Role[] = ['admin', 'checker', 'guest', 'banned']
  let selected = $state<AdminPersona | null>(null)
  let draft = $state<Role[]>([])
  let busy = $state(false)
  let error = $state('')

  function edit(member: AdminPersona) {
    selected = member
    draft = [...member.roles]
    error = ''
  }

  function toggle(role: Role, checked: boolean) {
    draft = checked
      ? [...draft, role]
      : draft.filter((item) => item !== role)
  }

  function close() {
    if (busy) return
    selected = null
    draft = []
    error = ''
  }

  async function save() {
    if (!selected || busy) return
    busy = true
    error = ''
    const result = await send({ kind: 'roles', id: selected.id, roles: draft })
    busy = false
    if (result.ok) close()
    else error = result.errors.form ?? 'Those roles could not be saved.'
  }

  function tierName(tier: AdminPersona['tier']) {
    return tier === 'pro' ? 'Pro' : tier === 'originals' ? 'Originals' : 'Free'
  }
</script>

<section class="panel role-panel" aria-labelledby="roles-heading">
  <div class="heading">
    <div>
      <h2 id="roles-heading">People &amp; roles</h2>
      <p>Community titles live separately from paid memberships.</p>
    </div>
    <span class="count">{members.length} accounts</span>
  </div>
  <div class="members">
    {#each members as member (member.id)}
      <div class="member">
        <div class="person">
          <strong>{member.name}</strong>
          <span>{member.email}</span>
        </div>
        <div class="labels">
          {#each member.roles as role (role)}
            <button
              type="button"
              class={['badge', 'role-' + role]}
              aria-label={'Edit ' + roleNames[role] + ' role for ' + member.name}
              onclick={() => edit(member)}>{roleNames[role]}</button
            >
          {:else}
            <button type="button" class="badge empty-role" onclick={() => edit(member)}
              >Add title</button
            >
          {/each}
          <span class={['badge', 'tier-' + member.tier]}>{tierName(member.tier)}</span>
        </div>
        <button class="edit" type="button" onclick={() => edit(member)}>Edit</button>
      </div>
    {/each}
  </div>
</section>

{#if selected}
  <Dialog label={'Community roles for ' + selected.name} art="ginkgo" close={close}>
    <span class="kicker">COMMUNITY ACCESS</span>
    <h2>{selected.name}</h2>
    <p class="intro">
      Choose the titles this account should carry. Leave every title off for no special role.
    </p>
    <div class="choices">
      {#each options as role (role)}
        <label class="choice">
          <input
            type="checkbox"
            checked={draft.includes(role)}
            disabled={busy || (selected.id === viewerId && (role === 'admin' || role === 'banned'))}
            onchange={(event) => toggle(role, event.currentTarget.checked)}
          />
          <span class={['badge', 'role-' + role]}>{roleNames[role]}</span>
          {#if role === 'admin'}
            <small>Manage community roles and editorial access</small>
          {:else if role === 'checker'}
            <small>Publish fact-checks and verification notes</small>
          {:else if role === 'guest'}
            <small>Read all Originals without a subscription</small>
          {:else}
            <small>Read-only access</small>
          {/if}
        </label>
      {/each}
    </div>
    {#if selected.id === viewerId}
      <p class="guard">Your administrator access cannot be removed or disabled from your own account.</p>
    {/if}
    <p class="footnote">Free, Originals and Pro memberships are managed separately and cannot be assigned here.</p>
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
  .role-panel {
    margin-block: 22px 30px;
  }
  .heading,
  .member,
  .labels,
  .actions {
    display: flex;
    align-items: center;
  }
  .heading {
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 13px;
  }
  .heading h2 {
    font-size: 20px;
  }
  .heading p,
  .person span {
    color: var(--muted);
    font-size: 12px;
    margin-top: 5px;
  }
  .count {
    color: var(--quiet);
    font: 11px var(--mono);
    white-space: nowrap;
  }
  .members {
    display: grid;
  }
  .member {
    gap: 13px;
    justify-content: space-between;
    padding: 13px 0;
    border-top: 1px solid var(--line);
  }
  .person {
    min-width: 130px;
    display: flex;
    flex-direction: column;
  }
  .person strong {
    font-size: 14px;
  }
  .person span {
    overflow-wrap: anywhere;
  }
  .labels {
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 6px;
  }
  .labels button.badge {
    cursor: pointer;
  }
  .edit {
    color: var(--muted);
    font-size: 12px;
    padding: 6px;
  }
  .edit:hover {
    color: var(--aqua);
  }
  .empty-role {
    color: var(--muted);
    border-style: dashed;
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
    flex-wrap: wrap;
  }
  @media (max-width: 720px) {
    .member {
      align-items: flex-start;
      flex-wrap: wrap;
    }
    .person {
      flex: 1 1 100%;
    }
    .labels {
      justify-content: flex-start;
    }
    .choice {
      grid-template-columns: 19px auto;
    }
    .choice small {
      grid-column: 2;
      text-align: left;
    }
  }
</style>
