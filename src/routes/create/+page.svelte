<script lang="ts">
  import Feedback from '$lib/ui/Feedback.svelte'
  import { getPageFeedback } from '$lib/ui/notifications.svelte'
  import { untrack, tick } from 'svelte'
  import { goto } from '$app/navigation'
  import { access, roster, type Issues } from '$lib/domain'
  import { regions, topics } from '$lib/catalog'
  import { cycle, deck } from '$lib/art'
  import { send } from '$lib/client'
  import { commandSchema, issues } from '$lib/validate'
  import Picker from '$lib/editor/Picker.svelte'
  import Sheet from '$lib/editor/Sheet.svelte'
  import Switch from '$lib/ui/Switch.svelte'
  import Uploader from '$lib/ui/Uploader.svelte'
  import LinkFields from '$lib/ui/LinkFields.svelte'
  import Avatar from '$lib/ui/Avatar.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const feedback = getPageFeedback()
  const user = $derived(data.viewer)
  const caps = $derived(access(user))
  const areas = Object.entries(regions).map(([id, name]) => ({
    id,
    name,
    map: '/maps/' + id + (id === 'global' ? '.svg' : '.png')
  }))
  const people = roster.map((name) => ({ id: name, name }))
  const empty = () => ({
    kind: 'publish' as const,
    title: '',
    excerpt: '',
    body: '',
    resources: ['', '', ''],
    sources: ['', '', ''],
    region: 'global',
    topic: 'languages',
    original: false,
    author: user.name,
    verifier: roster[0]
  })
  let draft = $state(untrack(empty)),
    errors = $state<Issues>({}),
    busy = $state(false),
    attempted = $state(false)
  let files = $state<File[]>([]),
    proof = $state<File[]>([])
  const options = $derived(
    topics[draft.region].map((t, i) => ({ ...t, art: cycle(deck, data.seed + i) }))
  )
  const count = $derived(draft.body.trim() ? draft.body.trim().split(/\s+/).length : 0)
  const total = (list: File[]) => list.reduce((sum, f) => sum + f.size, 0)
  const checked = $derived(commandSchema.safeParse(draft))
  const problems = $derived({
    ...(attempted && !checked.success ? issues(checked.error) : {}),
    ...errors
  })
  function region(id: string) {
    draft.region = id
    draft.topic = topics[id][0].id
  }
  async function publish(event: SubmitEvent) {
    event.preventDefault()
    if (busy || caps.readOnly) return
    attempted = true
    errors = {}
    if (checked.success) {
      busy = true
      const outcome = await send(checked.data, files, draft.original ? proof : [])
      busy = false
      if (outcome.ok) {
        attempted = false
        draft = empty()
        files = []
        proof = []
        await goto('/story/' + outcome.id)
        feedback.show('Your story is live.')
        return
      }
      errors = outcome.errors
    }
    await tick()
    const first = document.querySelector<HTMLElement>('[aria-invalid=true],button.invalid')
    first?.focus()
  }
</script>

<svelte:head><title>Write • Foews</title></svelte:head>
{#if caps.readOnly}
  <div class="empty">
    <h1>Read-only access</h1>
    <a class="pill" href="/">Back to World</a>
  </div>
{:else}
  <form class="narrow" novalidate onsubmit={publish} oninput={() => (errors = {})}>
    <h1 class="sr">Write a story</h1>
    <div class="toolbar between">
      <div class="row"><Avatar art={user.avatar} size={33} />{user.name}</div>
      {#if caps.admin}
        <div class="row">
          <span class="small">Foews Original</span><Switch
            label="Foews Original"
            checked={draft.original}
            change={(on) => {
              draft.original = on
              errors = {}
            }}
          />
        </div>
      {/if}
    </div>
    {#if !draft.original}
      <div class="pickers">
        <Picker
          label="Region"
          options={areas}
          selected={draft.region}
          change={region}
          problem={problems.region}
        />
        <Picker
          label="Topic"
          {options}
          selected={draft.topic}
          change={(id) => (draft.topic = id)}
          problem={problems.topic}
        />
      </div>
    {:else}
      <label class="field"
        ><span>Byline</span>
        <input
          aria-label="Byline"
          bind:value={draft.author}
          aria-invalid={!!problems.author}
          aria-describedby={problems.author ? 'byline-error' : undefined}
        />
        <Feedback id="byline-error" message={problems.author} />
      </label>
    {/if}
    <section aria-label="Article text" class="page stack">
      <Sheet
        style="title"
        label="Title"
        bind:value={draft.title}
        placeholder="Give your story a title"
        problem={problems.title}
      />
      <Sheet
        style="summary"
        label="Excerpt"
        bind:value={draft.excerpt}
        placeholder="Summarize your story in a few sentences."
        problem={problems.excerpt}
      />
      <Sheet
        style="body"
        label="Article body"
        bind:value={draft.body}
        placeholder="Start writing your story…"
        problem={problems.body}
      />
    </section>
    <div class="panel stack">
      <div class="between">
        <h2>Links & files</h2>
        <span class="dim small">Optional</span>
      </div>
      <LinkFields bind:values={draft.resources} {attempted} />
      <Uploader bind:files used={draft.original ? total(proof) : 0} />
      {#if draft.original}
        <hr />
        <h2>Fact-check</h2>
        <Picker
          label="Fact-checker"
          selected={draft.verifier}
          options={people}
          change={(name) => (draft.verifier = name)}
          problem={problems.verifier}
        />
        <LinkFields bind:values={draft.sources} required {attempted} />
        <Uploader bind:files={proof} used={total(files)} strict />
      {/if}
    </div>
    <Feedback message={problems.form || problems.files} />
    <div class="publish between">
      <span class="mono small dim">{count} {count === 1 ? 'word' : 'words'}</span>
      <button class="pill primary" type="submit" disabled={busy}
        >{busy ? 'Publishing…' : draft.original ? 'Publish Original' : 'Publish post'}</button
      >
    </div>
  </form>
{/if}

<style>
  .toolbar {
    padding-block: 15px 24px;
    flex-wrap: wrap;
  }
  .pickers {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 13px;
    max-width: 540px;
  }
  .page {
    margin: 38px -8px 23px;
  }
  h2 {
    font-size: 18px;
  }
  .panel {
    border-radius: 20px;
  }
  .publish {
    padding-block: 24px;
  }
  hr {
    margin-block: 5px;
  }
  @media (max-width: 530px) {
    .pickers {
      grid-template-columns: 1fr;
    }
    .page {
      margin-top: 22px;
    }
  }
</style>
