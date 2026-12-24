<script lang="ts">
  import Feedback from './Feedback.svelte'
  import Download from '@lucide/svelte/icons/download'
  import Link from '@lucide/svelte/icons/link-2'
  import { download } from '../client'
  import type { Attachment } from '../domain'
  let { id, links, files }: { id: number; links: string[]; files: Attachment[] } = $props()
  let failed = $state('')
  async function get(file: Attachment) {
    failed = ''
    try {
      await download('/api/files/' + id + '/' + file.id, file.name)
    } catch {
      failed = 'Couldn’t download ' + file.name + '. Try again.'
    }
  }
</script>

{#if links.length || files.length}
  <div class="resources">
    {#each links as url (url)}
      <a href={url} target="_blank" rel="noopener noreferrer" title={url}
        ><Link size={16} /><span>{url.replace(/^https?:\/\//i, '')}</span></a
      >
    {/each}
    {#each files as file (file.id)}
      <button onclick={() => get(file)}><Download size={16} /><span>{file.name}</span></button>
    {/each}
    <Feedback message={failed} />
  </div>
{/if}

<style>
  .resources {
    display: grid;
    gap: 6px;
    min-width: 0;
  }
  a,
  button {
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 13px;
    border-radius: 11px;
    border: 1px solid var(--line);
    background: #ffffff06;
    padding: 10px 12px;
    text-align: left;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
  a:hover,
  button:hover {
    background: #ffffff0d;
    color: var(--aqua);
  }
  .resources :global(svg) {
    color: var(--aqua);
  }
</style>
