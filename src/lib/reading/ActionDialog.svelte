<script lang="ts">
  import { tick } from 'svelte'
  import Feedback from '../ui/Feedback.svelte'
  import { getPageFeedback } from '../ui/notifications.svelte'
  import Dialog from '../ui/Dialog.svelte'
  import LinkFields from '../ui/LinkFields.svelte'
  import Uploader from '../ui/Uploader.svelte'
  import { contact, type Story, type Viewer, type Issues } from '../domain'
  import { send } from '../client'
  let {
    action,
    story,
    user,
    close
  }: { action: 'report' | 'verify' | 'delete'; story: Story; user: Viewer; close: () => void } =
    $props()
  const feedback = getPageFeedback()
  const titles = {
    report: 'Report a story',
    verify: 'Fact-check a story',
    delete: 'Delete this story?'
  }
  const confirmations = {
    report: 'Thank you. We received your anonymous report.',
    verify: 'Your fact-check is live.',
    delete: 'Story deleted. You can restore it from your profile.'
  }
  let text = $state(''),
    sources = $state(['', '', '']),
    files = $state<File[]>([])
  let errors = $state<Issues>({}),
    attempted = $state(false),
    busy = $state(false),
    limited = $state(false)
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    busy = true
    attempted = true
    errors = {}
    const confirmation = confirmations[action]
    const id = story.id
    const result = await send(
      action === 'report'
        ? { kind: action, id, text }
        : action === 'verify'
          ? { kind: action, id, sources }
          : { kind: action, id },
      [],
      files
    )
    busy = false
    if (!result.ok) {
      errors = result.errors
      limited = !!result.limited
      return
    }
    close()
    await tick()
    feedback.show(confirmation)
  }
</script>

<Dialog
  label={titles[action]}
  art={story.cover}
  close={() => {
    if (!busy) close()
  }}
>
  <h2>{titles[action]}</h2>
  <p>{story.title}</p>
  <form onsubmit={submit} novalidate class="stack">
    {#if action === 'report'}
      <label class="field"
        ><span>What needs our attention?</span><textarea
          rows="4"
          placeholder="Tell us what happened…"
          bind:value={text}
          aria-invalid={!!errors.text}
          oninput={() => {
            if (!limited) errors = {}
          }}
        ></textarea></label
      >
      <Feedback message={errors.text}>
        {#if limited}<a class="inline-link" href={'mailto:' + contact}>{contact}</a>{/if}
      </Feedback>
    {:else if action === 'verify'}
      <div class="row">
        <span class="badge">{user.name}</span><span class="small dim">Three independent sources</span>
      </div>
      <LinkFields bind:values={sources} required {attempted} />
      <Uploader bind:files strict used={story.files.reduce((sum, f) => sum + f.size, 0)} />
    {:else}
      <p class="small">You can restore this story from your profile.</p>
    {/if}
    <Feedback message={errors.form || errors.files} />
    <div class="row">
      <button
        class={['pill', action === 'delete' ? 'danger' : 'primary']}
        type="submit"
        disabled={busy || limited}
        >{busy
          ? 'Working…'
          : action === 'delete'
            ? 'Delete story'
            : action === 'report'
              ? 'Send anonymously'
              : 'Confirm fact-check'}</button
      >
      <button class="pill" type="button" disabled={busy} onclick={close}>Cancel</button>
    </div>
  </form>
</Dialog>
