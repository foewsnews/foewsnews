<script lang="ts">
  import Profile from '$lib/account/Profile.svelte'
  import Feed from '$lib/reading/Feed.svelte'
  import RoleManager from '$lib/account/RoleManager.svelte'
  import { access, plans } from '$lib/domain'
  import Chevron from '$lib/ui/Chevron.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  const posts = $derived(
    data.stories.filter((p) => p.writer.id === user.id && (p.region !== 'originals' || caps.originals))
  )
</script>

<svelte:head><title>Account • Foews</title></svelte:head>
{#key user.id}<Profile {user} />{/key}
{#if caps.admin}<RoleManager members={data.managedAccounts ?? []} viewerId={user.id} />{/if}
{#if !caps.readOnly}
  <a class="plan between panel" href="/membership">
    <div>
      <h2>
        {caps.guest && user.tier === 'free'
          ? 'Guest access'
          : user.tier === 'free'
            ? 'Foews Originals'
            : 'Foews ' + plans[user.tier].name}
      </h2>
      <p class="small">
        {caps.tools
          ? 'Manage membership and API keys'
          : caps.admin
            ? 'Editorial access included'
            : caps.guest
              ? 'Guest access includes every Original'
              : user.tier === 'free'
                ? 'Read every Original from €1.99 a month'
                : 'Manage membership'}
      </p>
    </div>
    <Chevron size={22} />
  </a>
{/if}
<div class="section between">
  <h2>Your posts</h2>
  {#if !caps.readOnly}<a class="pill" href="/create">New post</a>{/if}
</div>
<Feed stories={posts} {user} seed={data.seed} ads={false} />
{#if data.deleted.length}
  <h2 class="section">Deleted posts</h2>
  <Feed stories={data.deleted} {user} seed={data.seed} ads={false} />
{/if}

<style>
  .plan {
    margin-top: 15px;
    padding-block: 21px;
  }
  .plan h2 {
    font-size: 18px;
    margin-block: 0 5px;
  }
  .plan:hover {
    border-color: var(--hover);
    color: var(--aqua);
  }
</style>
