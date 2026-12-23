<script lang="ts">
  import { getPageFeedback } from '$lib/ui/notifications.svelte'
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
    busy = $state(false)
  const feedback = getPageFeedback()
  let selected = $state<number | null>(null)
  const teaser = $derived(
    data.stories.find(
      (a) =>
        a.region === 'originals' && a.id === (selected ?? Number(page.url.searchParams.get('story')))
    )
  )
  const tiers = ['originals', 'pro'] as const
  async function cancel() {
    if (busy) return
    busy = true
    const response = await send({ kind: 'membership', tier: 'free' })
    busy = false
    confirm = false
    if (response.ok) feedback.show('Membership ended.')
    else feedback.show(response.errors.form, 'error')
  }
  function success() {
    checkout = null
    feedback.show('Your membership is active.')
    if (teaser) goto('/story/' + teaser.id)
  }
</script>

<svelte:head><title>Membership • Foews</title></svelte:head>
<h1 class="section">Membership</h1>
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
          {:else}<button class="pill primary" onclick={() => (checkout = tier)}
              >Choose {plans[tier].name}<Chevron /></button
            >{/if}
        </div>
      </section>
    {/each}
  </div>
  <section class="tools" aria-label="Foews developer tools">
    <article class="tool-card panel">
      <div class="tool-art">
        <img
          src="/tools/giornalista.webp"
          alt="Foews mark surrounded by pink and blue cherry blossoms"
          width="1536"
          height="1536"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="tool-copy">
        <span class="tool-kicker">For your terminal</span>
        <h3 class="mono tool-title">quotidiano</h3>
        <p>
          A fast, keyboard-first window into the latest Foews stories. Browse by region, follow a topic
          and open the full text without leaving your terminal.
        </p>
      </div>
    </article>
    <article class="tool-card panel">
      <div class="tool-art">
        <img
          src="/tools/quotidiano.webp"
          alt="Foews mark framed by magenta and cyan ginkgo leaves"
          width="1536"
          height="1536"
          loading="lazy"
          decoding="async"
        />
      </div>
      <div class="tool-copy">
        <span class="tool-kicker">For Python workflows</span>
        <h3 class="mono tool-title">giornalista</h3>
        <p>
          Your newsroom in Python. Read stories, publish posts and submit fact-checks using the same
          permissions as your Foews account.
        </p>
      </div>
    </article>
  </section>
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
  <Dialog
    label="Cancel membership"
    art="pine"
    close={() => {
      if (!busy) confirm = false
    }}
  >
    <h2>End your membership?</h2>
    <p>
      {caps.admin
        ? 'Your editorial access will stay active.'
        : caps.guest
          ? 'You’ll keep guest access to Originals.'
          : 'You’ll lose access to Originals and see subscription prompts again.'}
      {caps.tools ? 'Both API keys will be revoked.' : ''}
    </p>
    <div class="row">
      <button class="pill danger" disabled={busy} onclick={cancel}>End membership</button><button
        class="pill"
        disabled={busy}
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
    align-items: stretch;
    gap: 18px;
  }
  .tool-card {
    min-width: 0;
    overflow: hidden;
    padding: 0;
    display: flex;
    flex-direction: column;
    transition:
      transform var(--motion),
      border-color var(--quick),
      background-color var(--quick);
  }
  .tool-card:hover {
    transform: translateY(-3px);
    border-color: var(--hover);
    background: var(--panel);
  }
  .tool-art {
    position: relative;
    overflow: hidden;
    aspect-ratio: 16 / 9;
    background: var(--page);
  }
  .tool-art:after {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: linear-gradient(180deg, transparent 60%, #090a1040);
  }
  .tool-art img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
    transition: transform var(--photo-motion);
  }
  .tool-card:hover .tool-art img {
    transform: scale(1.055);
  }
  .tool-copy {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
    padding: clamp(19px, 2.4vw, 27px);
  }
  .tool-kicker {
    color: var(--muted);
    font-size: 11px;
    letter-spacing: 0.055em;
    text-transform: uppercase;
  }
  .tool-title {
    color: var(--aqua);
    font-size: 19px;
    margin: 0;
    transform-origin: left center;
    transition:
      color var(--quick),
      transform var(--motion);
  }
  .tool-card:nth-child(2) .tool-title {
    color: var(--rose);
  }
  .tool-card:hover .tool-title {
    transform: translateX(3px) scale(1.035);
  }
  .tool-copy p {
    font-size: 14px;
    line-height: 1.65;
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
    .tool-art {
      aspect-ratio: 16 / 8.5;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .tool-card,
    .tool-art img,
    .tool-title {
      transition: none;
    }
    .tool-card:hover,
    .tool-card:hover .tool-art img,
    .tool-card:hover .tool-title {
      transform: none;
    }
  }
</style>
