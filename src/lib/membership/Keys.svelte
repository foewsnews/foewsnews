<script lang="ts">
  import { onDestroy } from 'svelte'
  import { fade } from 'svelte/transition'
  import Copy from '@lucide/svelte/icons/copy'
  import Eye from '@lucide/svelte/icons/eye'
  import EyeOff from '@lucide/svelte/icons/eye-off'
  import { products, type Viewer, type Product } from '../domain'
  import { send } from '../client'
  import Dialog from '../ui/Dialog.svelte'
  let { user }: { user: Viewer } = $props()
  let secrets = $state<Partial<Record<Product, string>>>({})
  let ask = $state<{ product: Product; operation: 'rotate' | 'revoke' } | null>(null)
  let busy = $state(false)
  type Feedback = { text: string; tone: 'success' | 'error' }
  let feedback = $state<Partial<Record<Product, Feedback>>>({})
  const timers = new Map<Product, ReturnType<typeof setTimeout>>()
  const feedbackTimers = new Map<Product, ReturnType<typeof setTimeout>>()
  function hide(product: Product) {
    const timer = timers.get(product)
    if (timer) clearTimeout(timer)
    timers.delete(product)
    delete secrets[product]
  }
  function hideAll() {
    products.forEach(hide)
  }
  function clearFeedback(product: Product) {
    const timer = feedbackTimers.get(product)
    if (timer) clearTimeout(timer)
    feedbackTimers.delete(product)
    delete feedback[product]
  }
  function notify(product: Product, text: string, tone: Feedback['tone'] = 'success') {
    clearFeedback(product)
    feedback[product] = { text, tone }
    feedbackTimers.set(
      product,
      setTimeout(() => {
        delete feedback[product]
        feedbackTimers.delete(product)
      }, 3600)
    )
  }
  onDestroy(() => {
    hideAll()
    for (const timer of feedbackTimers.values()) clearTimeout(timer)
    feedbackTimers.clear()
  })
  async function key(product: Product, operation: 'reveal' | 'rotate' | 'revoke') {
    if (busy) return
    clearFeedback(product)
    busy = true
    hide(product)
    const hadKey = user.keys[product]
    const outcome = await send({ kind: 'key', product, operation })
    if (!outcome.ok) notify(product, outcome.errors.form, 'error')
    else if (operation === 'reveal') {
      secrets[product] = outcome.key
      timers.set(
        product,
        setTimeout(() => {
          delete secrets[product]
          timers.delete(product)
        }, 30000)
      )
    } else if (operation === 'rotate') {
      notify(
        product,
        hadKey ? 'Fresh key ready. The previous one is retired.' : 'You’re all set. Your key is ready.'
      )
    } else {
      notify(product, 'Key retired. Access is closed.')
    }
    busy = false
    ask = null
  }
  async function copy(product: Product) {
    const value = secrets[product]
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      notify(product, 'Copied. Keep it somewhere safe.')
    } catch {
      notify(product, 'Select the key and copy it manually.', 'error')
    }
  }
</script>

<svelte:window onblur={hideAll} />
<section class="panel stack">
  <h2>API keys</h2>
  <p class="small">Each tool has its own key. Replacing one leaves the other working.</p>
  {#each products as product (product)}
    <div class="key stack tight">
      <div class="key-heading">
        <h3 class="mono">{product}</h3>
        {#if feedback[product]}
          <span
            class={['feedback', 'small', feedback[product].tone]}
            role={feedback[product].tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            transition:fade={{ duration: 240 }}>{feedback[product].text}</span
          >
        {/if}
      </div>
      {#if user.keys[product]}
        <div class="between">
          <code>{secrets[product] ?? product + '_••••••••••••••••••••'}</code>
          <div class="row">
            <button
              class="bubble"
              aria-label={(secrets[product] ? 'Hide ' : 'Reveal ') + product + ' key'}
              disabled={busy}
              onclick={() => (secrets[product] ? hide(product) : key(product, 'reveal'))}
            >
              {#if secrets[product]}<EyeOff size={17} />{:else}<Eye size={17} />{/if}
            </button>
            {#if secrets[product]}<button
                class="bubble"
                aria-label={'Copy ' + product + ' key'}
                onclick={() => copy(product)}><Copy size={16} /></button
              >{/if}
          </div>
        </div>
        <div class="row">
          <button
            class="pill"
            aria-label={'Regenerate ' + product + ' key'}
            onclick={() => (ask = { product, operation: 'rotate' })}>Regenerate</button
          >
          <button
            class="pill danger"
            aria-label={'Revoke ' + product + ' key'}
            onclick={() => (ask = { product, operation: 'revoke' })}>Revoke</button
          >
        </div>
      {:else}
        <div class="between">
          <span class="dim small">Revoked</span><button
            class="pill"
            disabled={busy}
            aria-label={'Generate ' + product + ' key'}
            onclick={() => key(product, 'rotate')}>Generate key</button
          >
        </div>
      {/if}
    </div>
  {/each}
</section>
{#if ask}
  <Dialog label="Change API key" art="transistor" close={() => (ask = null)}>
    <h2>{ask.operation === 'rotate' ? 'Replace' : 'Revoke'} the {ask.product} key?</h2>
    <p>Anything using the old key will stop working immediately.</p>
    <div class="row">
      <button class="pill primary" disabled={busy} onclick={() => ask && key(ask.product, ask.operation)}
        >Confirm</button
      ><button class="pill" onclick={() => (ask = null)}>Cancel</button>
    </div>
  </Dialog>
{/if}

<style>
  .key {
    border-top: 1px solid var(--line);
    padding-top: 18px;
  }
  .key-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 14px;
  }
  .feedback {
    display: inline-block;
    max-width: 100%;
  }
  .feedback.success {
    color: var(--green);
  }
  .feedback.error {
    color: var(--rose);
  }
  code {
    color: var(--aqua);
    font: 500 13px/1.6 var(--mono);
    user-select: all;
    min-width: 0;
  }
  .between .row {
    flex: none;
  }
</style>
