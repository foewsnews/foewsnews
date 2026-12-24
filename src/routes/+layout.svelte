<script lang="ts">
  import '$lib/theme.css'
  import { afterNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { access } from '$lib/domain'
  import Feedback from '$lib/ui/Feedback.svelte'
  import { createFeedback, setPageFeedback } from '$lib/ui/notifications.svelte'
  import UserRound from '@lucide/svelte/icons/user-round'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Contact from '$lib/ui/Contact.svelte'
  import Rail from '$lib/ui/Rail.svelte'
  import Sparkles from '@lucide/svelte/icons/sparkles'
  import type { LayoutProps } from './$types'
  let { data, children }: LayoutProps = $props()
  const feedback = setPageFeedback(createFeedback())
  let showContact = $state(false)
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  afterNavigate(() => {
    showContact = false
  })
</script>

<a class="skip" href="#content">Skip to content</a>
<Rail viewer={user} contact={() => (showContact = true)} />
<div class={['surface', { compact: user.compact, brief: !user.excerpts }]}>
  <div class="shell">
    <header>
      <button class="brand" onclick={() => (showContact = true)} aria-label="Foews contacts"
        ><img src="/foews.svg" alt="" width="26" height="26" />Foews</button
      >
      <span class="motto" class:limited={caps.readOnly}>What happened today</span>
      <div class="right">
        {#if !caps.readOnly && page.url.pathname !== '/membership'}
          <a class="membership pill" href="/membership"
            ><Sparkles size={14} />{user.tier === 'pro'
              ? 'Pro'
              : caps.originals
                ? 'Membership'
                : 'Subscribe'}</a
          >
        {/if}
        {#if caps.signedIn}
          <a class="account" href="/account" aria-label="My profile"
            ><Avatar art={user.avatar} size={33} /></a
          >
        {:else if page.url.pathname !== '/account'}
          <a class="join pill" href="/account"><UserRound size={15} /> Join Foews</a>
        {/if}
      </div>
    </header>
    <main id="content">{@render children()}</main>
  </div>
</div>
<Feedback message={feedback.message} floating />
{#if showContact}<Contact close={() => (showContact = false)} />{/if}

<style>
  .skip {
    position: fixed;
    top: -150px;
    background: white;
    color: black;
    border-radius: 10px;
    padding: 14px;
    z-index: 40;
  }
  .skip:focus {
    top: 12px;
    left: 12px;
  }
  .surface {
    margin-left: var(--rail);
    padding: 0 var(--gap) 80px;
  }
  .shell {
    max-width: 1140px;
    margin: auto;
  }
  header,
  .right,
  .brand,
  .motto {
    display: flex;
    align-items: center;
  }
  header {
    height: 80px;
    gap: 16px;
  }
  .brand {
    gap: 8px;
    font-size: 25px;
    line-height: 1;
    letter-spacing: -0.06em;
    font-weight: 710;
  }
  .brand img {
    display: none;
  }
  .brand:hover {
    color: var(--rose);
  }
  .motto {
    font-size: 13px;
    color: var(--muted);
    gap: 12px;
  }
  .motto:before {
    content: '';
    height: 5px;
    width: 5px;
    border-radius: 50%;
    background: var(--rose);
    box-shadow: 0 0 10px #fa89c269;
  }
  .right {
    margin-left: auto;
    gap: 19px;
  }
  .membership,
  .join {
    background: color-mix(in srgb, var(--rose) 5%, transparent);
    color: var(--blush);
    border-color: color-mix(in srgb, var(--rose) 20%, transparent);
    font-size: 13px;
    min-height: 36px;
    padding: 8px 15px;
  }
  .membership:hover,
  .join:hover {
    background: color-mix(in srgb, var(--rose) 12%, transparent);
    border-color: color-mix(in srgb, var(--rose) 30%, transparent);
  }
  .account {
    border-radius: 100%;
    display: flex;
    align-items: center;
  }
  .account:hover {
    transform: scale(1.075);
  }
  @media (max-width: 760px) {
    header {
      height: 66px;
      gap: 12px;
    }
    .brand {
      font-size: 21px;
    }
    .brand img {
      display: block;
    }
    .motto {
      font-size: 12px;
      gap: 8px;
    }
    .surface {
      padding-bottom: calc(94px + env(safe-area-inset-bottom));
    }
    .right {
      gap: 10px;
    }
    .membership,
    .join {
      padding: 7px 11px;
      font-size: 12px;
    }
  }
  @media (max-width: 495px) {
    .brand {
      font-size: 0;
      gap: 0;
    }
    .motto {
      font-size: 11px;
    }
    .membership :global(svg),
    .join :global(svg) {
      display: none;
    }
  }
  @media (max-width: 365px) {
    header {
      gap: 6px;
    }
    .membership,
    .join {
      font-size: 11px;
      padding: 6px 8px;
    }
    .motto:not(.limited) {
      max-width: 93px;
      line-height: 1.25;
    }
  }
</style>
