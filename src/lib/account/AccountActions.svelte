<script lang="ts">
  import LogOut from '@lucide/svelte/icons/log-out'
  import Trash from '@lucide/svelte/icons/trash-2'
  import { tick } from 'svelte'
  import { send } from '../client'
  import Dialog from '../ui/Dialog.svelte'
  import Feedback from '../ui/Feedback.svelte'
  import { getPageFeedback } from '../ui/notifications.svelte'
  let { accountId }: { accountId: string } = $props()
  let busy = $state(false)
  let confirm = $state(false)
  let error = $state('')
  const feedback = getPageFeedback()
  async function leave(remove: boolean) {
    if (busy) return
    busy = true
    const response = await send(
      remove ? { kind: 'remove-account', accountId, confirm: true } : { kind: 'logout', accountId }
    )
    busy = false
    if (!response.ok) {
      if (remove) error = response.errors.form
      else feedback.show(response.errors.form, 'error')
      return
    }
    confirm = false
    feedback.show(remove ? 'Your account has been removed.' : 'You’re signed out.')
    await tick()
    window.scrollTo({ top: 0 })
    document.querySelector<HTMLElement>('#content h1')?.focus({ preventScroll: true })
  }
</script>

<div class="account-actions">
  <button class="pill" onclick={() => leave(false)} disabled={busy}><LogOut size={17} />Sign out</button
  >
  <button
    class="pill danger remove"
    aria-haspopup="dialog"
    onclick={() => {
      confirm = true
      error = ''
    }}
    disabled={busy}
  >
    <Trash size={17} />Remove account
  </button>
</div>

{#if confirm}
  <Dialog
    label="Remove account"
    danger
    art="spider-lily"
    close={() => {
      if (!busy) confirm = false
    }}
  >
    <h2>Remove your account?</h2>
    <p>
      You’ll lose your profile, API keys and all your posts, including those you could still restore.
      You’ll be signed out right away.
    </p>
    <p class="warning">This can’t be undone.</p>
    <Feedback message={error} />
    <div class="row">
      <button class="pill danger" onclick={() => leave(true)} disabled={busy}
        >{busy ? 'Removing…' : 'Remove account'}</button
      >
      <button class="pill" onclick={() => (confirm = false)} disabled={busy}>Keep account</button>
    </div>
  </Dialog>
{/if}

<style>
  .account-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    margin-top: 36px;
    border-top: 1px solid var(--line);
    padding-top: 26px;
  }
  .remove {
    min-height: 51px;
    min-width: 215px;
    padding-inline: 26px;
    font-size: 15px;
  }
  .warning {
    color: var(--red);
    font-weight: 550;
  }
  @media (max-width: 520px) {
    .account-actions button {
      width: 100%;
    }
  }
</style>
