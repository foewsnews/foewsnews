<script lang="ts">
  import { writersFor, groupWriters } from '$lib/domain'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Hero from '$lib/ui/Hero.svelte'
  import { page } from '$app/state'
  import { replaceState } from '$app/navigation'
  import Search from '@lucide/svelte/icons/search'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const first = $derived(page.state.first ?? page.url.searchParams.get('first') ?? '')
  const last = $derived(page.state.last ?? page.url.searchParams.get('last') ?? '')
  const groups = $derived(groupWriters(writersFor(data.stories), first, last))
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
        <a class="person" href={'/writers/' + writer.id}
          ><Avatar art={writer.avatar} size={39} />{writer.name}{#if writer.guest}<span
              class="badge guest">Guest</span
            >{/if}</a
        >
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
    gap: 12px;
    border-radius: 40px;
    padding: 6px 19px 6px 6px;
    background: var(--surface);
    border: 1px solid var(--line);
    font-size: 14px;
    font-weight: 540;
    max-width: 100%;
  }
  .person:hover {
    border-color: var(--hover);
    background: var(--panel);
    transform: translateY(-2px);
    --zoom: 1.1;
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
  }
</style>
