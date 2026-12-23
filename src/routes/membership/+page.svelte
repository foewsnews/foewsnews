<script lang="ts">
  import { page } from '$app/state'
  import { goto } from '$app/navigation'
  import { access, plans } from '$lib/domain'
  import { send } from '$lib/client'
  import Dialog from '$lib/ui/Dialog.svelte'
  import Keys from '$lib/membership/Keys.svelte'
  import Checkout from '$lib/membership/Checkout.svelte'
  import Teasers from '$lib/membership/Teasers.svelte'
  import Photo from '$lib/ui/Photo.svelte'
  import Chevron from '$lib/ui/Chevron.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  let checkout = $state<'originals' | 'pro' | null>(null),
    confirm = $state(false),
    message = $state(''),
    error = $state(''),
    busy = $state(false)
  let selected = $state<number | null>(null)
  const teaser = $derived(
    data.stories.find(
      (a) =>
        a.region === 'originals' && a.id === (selected ?? Number(page.url.searchParams.get('story')))
    )
  )
  const tiers = ['originals', 'pro'] as const
  async function cancel() {
    busy = true
    const response = await send({ kind: 'membership', tier: 'free' })
    busy = false
    confirm = false
    if (!response.ok) error = response.errors.form
    else message = 'Your membership has ended.'
  }
  function success() {
    checkout = null
    message = 'Your membership is active.'
    if (teaser) goto('/story/' + teaser.id)
  }
</script>

<svelte:head><title>Membership • Foews</title></svelte:head>
<h1 class="section">Membership</h1>
{#if message}<p class="good" role="status">{message}</p>{/if}
{#if error}<div class="notice" role="alert">{error}</div>{/if}
{#if caps.readOnly}
  <p>This account has read-only access.</p>
{:else}
  {#if teaser && !caps.originals}<div class="row interest">
      <span class="badge">Original</span>{teaser.title}
    </div>{/if}
  {#if caps.admin}
    <p>Editorial access already includes every Original.</p>
  {:else if caps.guest}
    <p>Guest access includes every Original. Pro is available as an optional upgrade.</p>
  {/if}
  <div class="plans">
    {#each tiers as tier (tier)}
      <section class="plan panel">
        <div class="art"><Photo art={tier === 'pro' ? 'coil' : 'orchid'} priority /></div>
        <div class="details">
          <div class="between">
            <h2>{plans[tier].name}</h2>
            {#if user.tier === tier}<span class="badge good">Current plan</span>{/if}
          </div>
          <div class="price">{plans[tier].price}<span> / month</span></div>
          {#if tier === 'pro'}
            <p>Everything in Originals, plus two tools for your terminal and Python projects.</p>
          {:else}
            <p>
              Every investigation, interview and technical deep dive in the archive. No subscription
              prompts in your feed.
            </p>
          {/if}
          {#if user.tier === tier}
            <div class="row">
              <a class="pill primary" href="/originals">Read Originals</a><button
                class="pill"
                onclick={() => (confirm = true)}>Cancel membership</button
              >
            </div>
          {:else if tier === 'originals' && (caps.admin || caps.guest)}
            <a class="pill" href="/originals">Read Originals</a>
          {:else}<button
              class="pill primary"
              onclick={() => (checkout = tier)}>Choose {plans[tier].name}<Chevron /></button
            >{/if}
        </div>
      </section>
    {/each}
  </div>
  <div class="tools panel">
    <div>
      <h3 class="mono">quotidiano</h3>
      <p>
        Read the latest Foews stories without leaving your terminal. Browse by region, pick a topic and
        open the full text with your keyboard.
      </p>
    </div>
    <div>
      <h3 class="mono">giornalista</h3>
      <p>
        Bring Foews into a Python notebook or script. Read stories, publish posts and submit fact-checks
        using the same permissions you have here.
      </p>
    </div>
  </div>
  {#if caps.tools}<Keys {user} />{/if}
  {#if !caps.originals}<Teasers
      stories={data.stories}
      select={(id) => {
        selected = id
        checkout = 'originals'
      }}
    />{/if}
{/if}
{#if checkout}<Checkout
    tier={checkout}
    {user}
    close={() => {
      checkout = null
      selected = null
    }}
    {success}
  />{/if}
{#if confirm}
  <Dialog label="Cancel membership" art="pine" close={() => (confirm = false)}>
    <h2>End your membership?</h2>
    <p>
      {caps.admin
        ? 'Your editorial access will stay active.'
        : 'Originals will lock and subscription prompts will return.'}
      {caps.tools ? 'Both API keys will be revoked.' : ''}
    </p>
    <div class="row">
      <button class="pill danger" disabled={busy} onclick={cancel}>End membership</button><button
        class="pill"
        onclick={() => (confirm = false)}>Keep plan</button
      >
    </div>
  </Dialog>
{/if}

<style>
  h1 {
    font-size: clamp(34px, 4vw, 47px);
  }
  .plans,
  .tools {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
    margin-block: 20px;
  }
  .plan {
    padding: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .art {
    position: relative;
    height: 155px;
    overflow: hidden;
  }
  .plan:hover {
    --zoom: 1.04;
  }
  .details {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 14px;
    flex: 1;
    padding: clamp(22px, 3vw, 34px);
  }
  .between {
    width: 100%;
  }
  .details p {
    flex: 1;
    margin-bottom: 8px;
  }
  .price {
    font-size: 39px;
    letter-spacing: -0.05em;
    font-weight: 625;
  }
  .price span {
    color: var(--muted);
    font-size: 14px;
    letter-spacing: 0;
    font-weight: 430;
  }
  .tools {
    gap: 30px;
  }
  h3 {
    color: var(--aqua);
    margin-bottom: 10px;
    font-size: 17px;
  }
  .tools div + div h3 {
    color: var(--rose);
  }
  .tools p {
    font-size: 14px;
  }
  .interest {
    margin-top: 15px;
  }
  @media (max-width: 740px) {
    .plans,
    .tools {
      grid-template-columns: 1fr;
    }
    .art {
      height: 115px;
    }
  }
</style>
