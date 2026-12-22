<script lang="ts">
  import { tick } from 'svelte'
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
  const titles = {
    report: 'Report a story',
    verify: 'Fact-check a story',
    delete: 'Delete this story?'
  }
  let acknowledgement = $state<HTMLHeadingElement>()
  let text = $state(''),
    sources = $state(['', '', '']),
    files = $state<File[]>([])
  let errors = $state<Issues>({}),
    attempted = $state(false),
    busy = $state(false),
    done = $state(false),
    limited = $state(false)
  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    busy = true
    attempted = true
    errors = {}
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
    if (action === 'delete') {
      close()
      return
    }
    done = true
    await tick()
    acknowledgement?.focus()
  }
</script>

<Dialog label={done ? 'Thank you' : titles[action]} art={story.cover} {close}>
  {#if done}
    <div class="stack appear">
      <img src="/foews.svg" alt="Foews" width="38" height="38" />
      <h2 tabindex="-1" bind:this={acknowledgement}>Thanks, {user.name}.</h2>
      {#if action === 'report'}<p>
          We’ve received your anonymous report. Our team will review it soon. Thanks for looking out for
          the people who read and write here.
        </p>
      {:else}<p>
          Your fact-check is live. Readers can now see the sources you used to verify this story.
        </p>{/if}
      <span class="kicker">The Foews team</span>
      <button class="pill primary" onclick={close}>Done</button>
    </div>
  {:else}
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
        {#if errors.text}<div class="notice" role="alert">
            {errors.text}
            {#if limited}<a href={'mailto:' + contact}>{contact}</a>{/if}
          </div>{/if}
      {:else if action === 'verify'}
        <div class="row">
          <span class="badge">{user.name}</span><span class="small dim">Three independent sources</span>
        </div>
        <LinkFields bind:values={sources} required {attempted} />
        <Uploader bind:files strict used={story.files.reduce((sum, f) => sum + f.size, 0)} />
      {:else}
        <p class="small">You can restore this story from your profile.</p>
      {/if}
      {#if errors.form || errors.files}<div class="notice" role="alert">
          {errors.form || errors.files}
        </div>{/if}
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
  {/if}
</Dialog>
