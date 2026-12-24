<script lang="ts">
  import { writersFor, groupWriters, access } from '$lib/domain'
  import RoleBadge from '$lib/ui/RoleBadge.svelte'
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
  const caps = $derived(access(data.viewer))
  const listedWriters = $derived(
    writersFor(
      caps.readOnly ? data.stories.filter((story) => story.region !== 'originals') : data.stories,
      caps.admin ? data.managedAccounts : undefined
    )
  )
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
        {#snippet identity()}
          <Avatar art={writer.avatar} size="person" />
          <span class="writer-name">{writer.name}</span>
          {#if !writer.member && writer.guest}<RoleBadge kind="guest" variant="responsive" />{/if}
        {/snippet}
        <div class="person">
          {#if writer.published}
            <a class="writer-link" title={writer.name} href={'/writers/' + writer.id}
              >{@render identity()}</a
            >
          {:else}
            <span class="writer-link" title={writer.name}>{@render identity()}</span>
          {/if}
          {#if writer.member && data.viewer.id}
            <RoleEditor member={writer.member} viewerId={data.viewer.id} />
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
    gap: 10px;
    min-width: 0;
    max-width: 100%;
    border-radius: 40px;
    padding: 5px 9px 5px 5px;
    background: var(--surface);
    border: 1px solid var(--line);
    transition:
      border-color var(--quick),
      background-color var(--quick),
      transform var(--motion);
  }
  .person:is(:hover, :focus-within) {
    border-color: var(--hover);
    background: var(--panel);
  }
  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
    .person:is(:hover, :focus-within) {
      transform: translateY(-2px);
      --zoom: 1.06;
    }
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
  .writer-name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  @media (max-width: 600px) {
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
    .person:has(:global(.role-tools)) {
      padding-right: 5px;
      gap: 8px;
    }
    .writer-link {
      gap: 8px;
    }
    .writer-name {
      display: -webkit-box;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      line-height: 1.3;
      white-space: normal;
    }
  }
</style>
