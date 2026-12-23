<script lang="ts">
  import type { Story } from '../domain'
  import Photo from '../ui/Photo.svelte'
  import Lock from '@lucide/svelte/icons/lock-keyhole'
  let { stories, select }: { stories: Story[]; select?: (id: number) => void } = $props()
  const originals = $derived(stories.filter((a) => a.region === 'originals').slice(0, 3))
</script>

{#if originals.length}
  <h2 class="section">What you’re missing</h2>
  <div class="teasers">
    {#each originals as post (post.id)}
      <a
        href={'/membership?story=' + post.id}
        onclick={(e) => {
          if (select) {
            e.preventDefault()
            select(post.id)
          }
        }}
      >
        <Photo art={post.cover} size={480} />
        <span class="badge"><Lock size={13} />{post.readTime}</span>
        <h3>{post.title}</h3>
      </a>
    {/each}
  </div>
{/if}

<style>
  .teasers {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
  }
  a {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    align-items: start;
    gap: 40px;
    padding: 21px;
    min-height: 224px;
    border-radius: 21px;
    overflow: hidden;
    border: 1px solid var(--line);
    isolation: isolate;
  }
  a:hover {
    --zoom: 1.08;
    border-color: var(--hover);
    transform: translateY(-3px);
  }
  a:after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(0deg, #07070aff, #07070ac9 44%, #07070a14);
  }
  span,
  h3 {
    z-index: 1;
  }
  h3 {
    line-height: 1.32;
  }
  .badge {
    background: #121218b8;
    backdrop-filter: blur(8px);
  }
  @media (max-width: 720px) {
    .teasers {
      grid-template-columns: 1fr;
    }
    a {
      min-height: 155px;
    }
  }
</style>
