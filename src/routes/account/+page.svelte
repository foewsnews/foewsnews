<script lang="ts">
  import Enrollment from '$lib/account/Enrollment.svelte'
  import Welcome from '$lib/account/Welcome.svelte'
  import AccountActions from '$lib/account/AccountActions.svelte'
  import { refresh } from '$lib/client'
  import { getPageFeedback } from '$lib/ui/notifications.svelte'
  import Profile from '$lib/account/Profile.svelte'
  import Feed from '$lib/reading/Feed.svelte'
  import { access, plans, type Identity } from '$lib/domain'
  import Chevron from '$lib/ui/Chevron.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const feedback = getPageFeedback()
  let welcome = $state<Pick<Identity, 'name' | 'avatar'>>()
  async function created({ name, avatar }: Identity) {
    welcome = { name, avatar }
    try {
      await refresh()
    } catch {
      feedback.show('Profile created. Refresh to see the changes.', 'warning')
    }
  }
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  const posts = $derived(
    data.stories.filter((p) => p.writer.id === user.id && (p.region !== 'originals' || caps.originals))
  )
</script>

<svelte:head><title>Account • Foews</title></svelte:head>
{#if welcome || !user.id}
  <div class="entry">
    {#if welcome}<Welcome {...welcome} />{:else}<Enrollment {created} demo={data.demo} />{/if}
  </div>
{:else}
  {#key user.id}<Profile {user} />{/key}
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

  <AccountActions accountId={user.id} />
{/if}

<style>
  .entry {
    display: grid;
    align-items: center;
    min-height: calc(100svh - 160px);
  }
  @media (max-width: 760px) {
    .entry {
      min-height: calc(100svh - 160px - env(safe-area-inset-bottom));
    }
  }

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
