<script lang="ts">
  import '$lib/theme.css'
  import { afterNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { enterPage } from '$lib/ui/motion'
  import { access, plans } from '$lib/domain'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Contact from '$lib/ui/Contact.svelte'
  import Rail from '$lib/ui/Rail.svelte'
  import Sparkles from '@lucide/svelte/icons/sparkles'
  import type { LayoutProps } from './$types'
  let { data, children }: LayoutProps = $props()
  let showContact = $state(false)
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  let content: HTMLElement
  let arrival: Animation | undefined
  afterNavigate(({ from, to, type }) => {
    showContact = false
    arrival?.cancel()
    if (from && to && type !== 'popstate' && from.url.pathname !== to.url.pathname)
      arrival = enterPage(content)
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
      <span class="motto">What happened today</span>
      <div class="right">
        {#if !caps.readOnly && page.url.pathname !== '/membership'}
          <a class="membership pill" href="/membership"
            ><Sparkles size={14} />{user.tier !== 'free'
              ? plans[user.tier].name
              : caps.originals
                ? 'Membership'
                : 'Subscribe'}</a
          >
        {/if}
        <a class="account" href="/account" aria-label="My profile"
          ><Avatar art={user.avatar} size={33} /></a
        >
      </div>
    </header>
    <main id="content" bind:this={content}>{@render children()}</main>
  </div>
</div>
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
  .membership {
    background: #fb96c10c;
    color: #ffb6d6;
    border-color: #ffa5d233;
    font-size: 13px;
    min-height: 36px;
    padding: 8px 15px;
  }
  .membership:hover {
    background: #ff9ec91f;
    border-color: #ff9ec94d;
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
    .membership {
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
    .membership :global(svg) {
      display: none;
    }
  }
  @media (max-width: 365px) {
    header {
      gap: 6px;
    }
    .membership {
      font-size: 11px;
      padding: 6px 8px;
    }
    .motto {
      max-width: 93px;
      line-height: 1.25;
    }
  }
</style>
