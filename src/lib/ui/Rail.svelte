<script lang="ts">
  import { page } from '$app/state'
  import { afterNavigate } from '$app/navigation'
  import { regionUrl, regions } from '../catalog'
  import { access, type Viewer } from '../domain'
  import Globe from '@lucide/svelte/icons/globe-2'
  import Feather from '@lucide/svelte/icons/feather'
  import Users from '@lucide/svelte/icons/users'
  import Pen from '@lucide/svelte/icons/square-pen'
  import Settings from '@lucide/svelte/icons/settings-2'
  import Star from '@lucide/svelte/icons/sparkles'
  import Avatar from './Avatar.svelte'
  let { viewer, contact }: { viewer: Viewer; contact: () => void } = $props()
  let nav: HTMLElement
  const path = $derived(page.url.pathname)
  const menu = [
    ['/originals', 'Foews Originals', Feather],
    ['/writers', 'Writers', Users],
    ['/create', 'Create a post', Pen],
    ['/membership', 'Membership', Star],
    ['/settings', 'Settings', Settings]
  ] as const
  afterNavigate(() => {
    const active = nav?.querySelector('[aria-current="page"]')
    if (active && matchMedia('(max-width:760px)').matches)
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  })
</script>

<aside>
  <button class="mark" aria-label="Contact Foews" onclick={contact}
    ><img src="/foews.svg" alt="" width="34" height="34" /></button
  >
  <nav bind:this={nav} aria-label="Foews navigation">
    {#each Object.entries(regions) as [id, name] (id)}
      <a
        href={regionUrl(id)}
        aria-current={path === regionUrl(id) ? 'page' : undefined}
        title={name}
        aria-label={name}
      >
        {#if id === 'global'}<Globe size={21} />{:else}<img
            src={'/maps/' + id + '.png'}
            width="25"
            height="25"
            alt=""
          />{/if}
      </a>
    {/each}
    <span class="divider"></span>
    {#each menu as [url, name, Icon] (url)}
      {#if url !== '/create' || !access(viewer).readOnly}
        {#if url === '/membership' && access(viewer).readOnly}
          <span
            class="disabled"
            aria-disabled="true"
            aria-label="Membership unavailable while account is banned"
            title="Membership unavailable while account is banned"><Icon size={20} /></span
          >
        {:else}
          <a
            href={url}
            aria-current={path.startsWith(url) ? 'page' : undefined}
            title={name}
            aria-label={name}><Icon size={20} /></a
          >
        {/if}
      {/if}
    {/each}
    <a
      class="user"
      href="/account"
      title="Account"
      aria-label="Account"
      aria-current={path === '/account' ? 'page' : undefined}
      ><Avatar art={viewer.avatar} size={29} /></a
    >
  </nav>
</aside>

<style>
  aside {
    position: fixed;
    inset: 0 auto 0 0;
    width: var(--rail);
    background: #101115f2;
    border-right: 1px solid var(--line);
    backdrop-filter: blur(20px);
    display: flex;
    flex-direction: column;
    z-index: 25;
    align-items: center;
    gap: 14px;
    padding: 17px 0 12px;
  }
  nav {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: clamp(4px, 0.95vh, 13px);
    width: 100%;
    min-height: 0;
    flex: 1;
    overflow: auto;
    scrollbar-width: none;
    overscroll-behavior: contain;
    padding: 5px 0;
  }
  a,
  .mark,
  .disabled {
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    flex: none;
    border: 1px solid transparent;
    border-radius: 15px;
    color: #b9bbc9;
  }
  a img {
    object-fit: contain;
    opacity: 0.72;
    transition: opacity 0.2s;
  }
  .disabled {
    display: grid;
    place-items: center;
    flex: none;
    color: #777987;
    opacity: 0.38;
    cursor: not-allowed;
    filter: grayscale(1);
  }
  .mark {
    border-radius: 50%;
    background: white;
    box-shadow: 0 6px 20px #0001;
  }
  .mark img {
    filter: invert(1);
    width: 29px;
    height: 29px;
  }
  .mark:is(:hover, :focus-visible) {
    box-shadow: 0 0 0 3px var(--aqua);
  }
  a:hover {
    color: #fff;
    background: #ffffff0b;
  }
  a:hover img,
  a[aria-current] img {
    opacity: 1;
  }
  a[aria-current] {
    background: #ffffff10;
    color: white;
    border-color: #ffffff15;
    box-shadow: inset 0 1px 0 #ffffff08;
  }
  a[aria-current]:before {
    position: absolute;
    left: 0;
    content: '';
    height: 19px;
    width: 3px;
    border-radius: 0 4px 4px 0;
    background: var(--rose);
  }
  .divider {
    height: 1px;
    width: 29px;
    background: var(--line);
    margin: 7px auto;
    flex: none;
  }
  .user {
    margin-top: auto;
  }
  @media (max-width: 760px) {
    aside {
      inset: auto 0 0;
      flex-direction: row;
      padding: 6px 0 calc(6px + env(safe-area-inset-bottom));
      width: auto;
      gap: 0;
      border: 0;
      border-top: 1px solid var(--line);
    }
    nav {
      flex-direction: row;
      gap: 5px;
      padding: 4px 14px;
      scroll-padding: 14px;
    }
    a {
      height: 43px;
      width: 43px;
    }
    a[aria-current]:before {
      display: none;
    }
    a[aria-current] {
      color: var(--rose);
      border-color: #ffabd734;
    }
    .divider {
      width: 1px;
      height: 26px;
      margin: 0 5px;
    }
    .user {
      margin: 0;
    }
    .mark {
      display: none;
    }
  }
</style>
