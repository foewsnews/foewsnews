<script lang="ts">
  import { labels, regionUrl } from '$lib/catalog'
  import { actionsFor, access } from '$lib/domain'
  import Heart from '$lib/reading/Heart.svelte'
  import Verification from '$lib/reading/Verification.svelte'
  import ActionDialog from '$lib/reading/ActionDialog.svelte'
  import Resources from '$lib/ui/Resources.svelte'
  import Avatar from '$lib/ui/Avatar.svelte'
  import Photo from '$lib/ui/Photo.svelte'
  import Flag from '@lucide/svelte/icons/flag'
  import Review from '@lucide/svelte/icons/search-check'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const post = $derived(data.article)
  const user = $derived(data.viewer)
  const permissions = $derived(actionsFor(user, post))
  const related = $derived(
    data.stories
      .filter(
        (a) =>
          a.id !== post.id &&
          (a.region === post.region || a.topic === post.topic) &&
          (a.region !== 'originals' || access(user).originals)
      )
      .slice(0, 3)
  )
  let action = $state<'report' | 'verify' | null>(null)
</script>

<svelte:head><title>{post.title} • Foews</title></svelte:head>
{#key post.id}
  <article class="narrow">
    <nav class="trail" aria-label="Breadcrumb">
      <a href={regionUrl(post.region)}>{labels[post.region]}</a>
      {#if post.region !== 'originals'}<span>•</span><a
          href={post.region === 'account'
            ? '/writers/' + post.writer.id
            : regionUrl(post.region) + '?topic=' + post.topic}>{post.topicLabel}</a
        >{/if}
    </nav>
    <h1>{post.title}</h1>
    {#if post.hasLead}<p class="lead">{post.excerpt}</p>{/if}
    <div class="byline">
      <a href={'/writers/' + post.writer.id}
        ><Avatar art={post.writer.avatar} size={36} />
        <div>
          <strong>{post.writer.name}</strong>{#if post.writer.guest}
            <span class="badge guest">Guest</span>{/if}<small>{post.team}</small>
        </div></a
      >
      <span>{post.published} · {post.readTime}</span>
    </div>
    <div class="info">
      <Verification story={post} inline />
      <Heart story={post} enabled={permissions.like} />
    </div>
    <div class="body">
      {#each post.body as p, i (i)}<p>{p}</p>{/each}
      <Resources id={post.id} links={post.resources} files={post.files} />
    </div>
    <div class="end"><span class="mono">\0</span></div>
    <div class="row">
      {#if permissions.report}<button class="pill" onclick={() => (action = 'report')}
          ><Flag size={14} />Report</button
        >{/if}
      {#if permissions.verify}<button class="pill" onclick={() => (action = 'verify')}
          ><Review size={16} />Fact-check</button
        >{/if}
    </div>
  </article>
  {#if related.length}
    <hr />
    <nav class="related" aria-label="Related stories">
      {#each related as story (story.id)}
        <a href={'/story/' + story.id}>
          <div class="art"><Photo art={story.cover} size={480} /></div>
          <span class="kicker">{story.topicLabel}</span>
          <h2>{story.title}</h2>
        </a>
      {/each}
    </nav>
  {/if}
{/key}
{#if action}<ActionDialog story={post} {action} {user} close={() => (action = null)} />{/if}

<style>
  article {
    padding-top: clamp(15px, 3vw, 54px);
  }
  .trail,
  .byline,
  .info,
  .byline a {
    display: flex;
    align-items: center;
    gap: 11px;
  }
  .trail {
    font: 500 13px/1.5 var(--mono);
    color: var(--aqua);
    margin-bottom: 19px;
  }
  .trail span {
    color: var(--muted);
  }
  a:hover {
    color: var(--rose);
  }
  h1 {
    font-size: clamp(33px, 4.2vw, 55px);
    line-height: 1.1;
  }
  h1 + .byline {
    margin-top: 24px;
  }
  .lead {
    font-size: clamp(17px, 1.8vw, 21px);
    line-height: 1.55;
    margin: 22px 0 26px;
    color: #c1c2ce;
  }
  .byline,
  .info {
    justify-content: space-between;
    font-size: 14px;
  }
  .byline {
    flex-wrap: wrap;
    margin-bottom: 17px;
  }
  .byline small,
  .byline > span {
    display: block;
    color: var(--muted);
    font-size: 12px;
  }
  .info {
    border-block: 1px solid var(--line);
    padding-block: 11px;
    align-items: flex-start;
  }
  .body {
    max-width: 710px;
    margin: 33px auto 0;
  }
  .body p {
    margin: 0 0 1.3em;
    font-size: clamp(17px, 1.6vw, 19px);
    color: #e1e2e8;
    line-height: 1.84;
    white-space: pre-wrap;
    letter-spacing: -0.012em;
  }
  .end {
    text-align: center;
    color: var(--rose);
    margin: 38px 0;
    font-size: 18px;
  }
  .related {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 19px;
  }
  .art {
    position: relative;
    overflow: hidden;
    height: 140px;
    border-radius: 17px;
    margin-bottom: 12px;
  }
  .related a:hover {
    --zoom: 1.05;
  }
  .related h2 {
    margin-top: 5px;
    font-size: 18px;
    line-height: 1.35;
  }
  @media (max-width: 680px) {
    .related {
      grid-template-columns: 1fr;
      gap: 28px;
    }
    .info {
      gap: 5px;
    }
    .trail {
      font-size: 12px;
    }
  }
</style>
