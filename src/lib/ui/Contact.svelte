<script lang="ts">
  import Dialog from './Dialog.svelte'
  import { contact } from '../domain'
  import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right'
  let { close }: { close: () => void } = $props()
  const links = [
    ['Email', contact, 'mailto:' + contact],
    ['Instagram', '@foewsnews', 'https://www.instagram.com/foewsnews'],
    ['Threads', '@foewsnews', 'https://www.threads.com/@foewsnews'],
    ['X', '@foewsnews', 'https://x.com/foewsnews'],
    ['Hacker News', 'foewsnews', 'https://news.ycombinator.com/user?id=foewsnews'],
    ['GitHub', 'foewsnews', 'https://github.com/foewsnews']
  ]
</script>

<Dialog label="Contact Foews" art="maple" {close}>
  <h2>Contact</h2>
  <div>
    {#each links as [label, handle, url] (label)}
      <a href={url} target={label === 'Email' ? undefined : '_blank'} rel="noreferrer"
        >{label}<span>{handle}</span><ArrowUpRight size={16} /></a
      >
    {/each}
  </div>
</Dialog>

<style>
  a {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 11px 9px;
    border-radius: 11px;
    font-size: 13px;
  }
  a:last-child {
    border: none;
  }
  span {
    margin-left: auto;
    color: var(--muted);
  }
  a:is(:hover, :focus-visible) {
    background: #ffffff0b;
  }
  a:hover,
  a:hover span {
    color: var(--aqua);
  }
  @media (max-width: 430px) {
    a {
      font-size: 13px;
      gap: 6px;
    }
  }
</style>
