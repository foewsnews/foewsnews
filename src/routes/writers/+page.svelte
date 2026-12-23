<script lang="ts">
  import { writersFor, groupWriters, access } from '$lib/domain'
  import type { AdminPersona, Writer } from '$lib/domain'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Hero from '$lib/ui/Hero.svelte'
  import RoleEditor from '$lib/account/RoleEditor.svelte'
  import { page } from '$app/state'
  import { replaceState } from '$app/navigation'
  import Search from '@lucide/svelte/icons/search'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const first = $derived(page.state.first ?? page.url.searchParams.get('first') ?? '')
  const last = $derived(page.state.last ?? page.url.searchParams.get('last') ?? '')
  const isAdmin = $derived(access(data.viewer).admin)
  const managedById = $derived(
    new Map<string, AdminPersona>(
      (data.managedAccounts ?? []).map((member) => [member.id, member] as const)
    )
  )
  const listedWriters = $derived.by(() => {
    const writers = new Map<string, Writer>(
      writersFor(data.stories).map((writer) => [writer.id, writer] as const)
    )
    for (const member of data.managedAccounts ?? []) {
      writers.set(member.id, {
        id: member.id,
        name: member.name,
        avatar: member.avatar,
        guest: member.roles.includes('guest') && !member.roles.includes('banned')
      })
    }
    return [...writers.values()].sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
    ) satisfies Writer[]
  })
  const groups = $derived(groupWriters(listedWriters, first, last))

  function filter(firstName: string, lastName: string) {
    const url = new URL(page.url)
    for (const [key, value] of [
      ['first', firstName],
      ['last', lastName]
    ]) {
      if (value) url.searchParams.set(key, value)
      else url.searchParams.delete(key)
    }
    replaceState(url, { ...page.state, first: firstName, last: lastName })
  }
</script>

<svelte:head><title>Writers • Foews</title></svelte:head>
<Hero title="Writers" section="writers" />
<div class="search panel">
  <Search size={19} />
  <input
    value={first}
    oninput={(e) => filter(e.currentTarget.value, last)}
    placeholder="First name"
    aria-label="First name"
    autocomplete="off"
  />
  <input
    value={last}
    oninput={(e) => filter(first, e.currentTarget.value)}
    placeholder="Last name"
    aria-label="Last name"
    autocomplete="off"
  />
</div>
{#each groups as [letter, writers] (letter)}
  <section>
    <h2 class="mono">{letter}</h2>
    <div class="row">
      {#each writers as writer (writer.id)}
        {@const member = managedById.get(writer.id)}
        <div class="person">
          <a class="writer-link" href={'/writers/' + writer.id}>
            <Avatar art={writer.avatar} size={39} />
            <span>{writer.name}</span>
            {#if !isAdmin && writer.guest}<span class="badge guest">Guest</span>{/if}
          </a>
          {#if isAdmin && member}
            <RoleEditor {member} viewerId={data.viewer.id} />
          {/if}
        </div>
      {/each}
    </div>
  </section>
{:else}
  <div class="empty">
    <p>Sorry, we couldn’t find a writer with that name.</p>
    <button class="pill" onclick={() => filter('', '')}>Clear search</button>
  </div>
{/each}

<style>
  .search {
    display: flex;
    gap: 10px;
    align-items: center;
    margin: 17px 0 25px;
    padding: 13px 15px 13px 22px;
    color: var(--muted);
    border-radius: 19px;
  }
  input {
    color: var(--text);
    border-radius: 12px;
  }
  h2 {
    display: flex;
    align-items: center;
    gap: 15px;
    margin-block: 26px 15px;
    font-size: 15px;
    color: var(--aqua);
  }
  h2:after {
    content: '';
    height: 1px;
    background: var(--line);
    flex: 1;
  }
  .person {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    max-width: 100%;
    border-radius: 40px;
    padding: 5px 8px 5px 5px;
    background: var(--surface);
    border: 1px solid var(--line);
    transition:
      border-color 0.18s var(--ease),
      background 0.18s var(--ease),
      transform 0.18s var(--ease);
  }
  .person:hover,
  .person:focus-within {
    border-color: var(--hover);
    background: var(--panel);
    transform: translateY(-2px);
    --zoom: 1.1;
  }
  .writer-link {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    border-radius: 40px;
    font-size: 14px;
    font-weight: 540;
  }
  .writer-link > span:not(.badge) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  @media (max-width: 560px) {
    .search {
      padding: 10px;
      gap: 7px;
    }
    .search :global(svg) {
      display: none;
    }
    input {
      padding: 10px;
    }
    .person {
      flex-wrap: wrap;
    }
  }
</style>
