<script lang="ts">
  import Feedback from '../ui/Feedback.svelte'
  import { createFeedback } from '../ui/notifications.svelte'
  import { onDestroy } from 'svelte'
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
  const feedback = { quotidiano: createFeedback(), giornalista: createFeedback() }
  const timers = new Map<Product, ReturnType<typeof setTimeout>>()
  function hide(product: Product) {
    const timer = timers.get(product)
    if (timer) clearTimeout(timer)
    timers.delete(product)
    delete secrets[product]
  }
  function hideAll() {
    products.forEach(hide)
  }
  onDestroy(hideAll)
  async function key(product: Product, operation: 'reveal' | 'rotate' | 'revoke') {
    if (busy) return
    feedback[product].clear()
    busy = true
    hide(product)
    const hadKey = user.keys[product]
    const outcome = await send({ kind: 'key', product, operation })
    if (!outcome.ok) feedback[product].show(outcome.errors.form, 'error')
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
      feedback[product].show(hadKey ? 'New key ready. The old one is retired.' : 'Your key is ready.')
    } else {
      feedback[product].show('Key revoked.')
    }
    busy = false
    ask = null
  }
  async function copy(product: Product) {
    const value = secrets[product]
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      feedback[product].show('Key copied. Keep it somewhere safe.')
    } catch {
      feedback[product].show('Select the key and copy it manually.', 'error')
    }
  }
</script>

<svelte:window onblur={hideAll} />
<section class="panel stack">
  <h2>API keys</h2>
  <p class="small">Each tool has its own key. Replacing one leaves the other working.</p>
  {#each products as product (product)}
    <div class="key stack" data-product={product}>
      <div class="key-heading">
        <h3 class="mono">{product}</h3>
        <Feedback message={feedback[product].message} tone="success" />
      </div>
      {#if user.keys[product]}
        <div class="key-value">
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
  <Dialog
    label="Change API key"
    danger={ask.operation === 'revoke'}
    art={ask.operation === 'revoke' ? 'spider-lily' : 'transistor'}
    close={() => {
      if (!busy) ask = null
    }}
  >
    <h2>{ask.operation === 'rotate' ? 'Replace' : 'Revoke'} the {ask.product} key?</h2>
    <p>Anything using the old key will stop working immediately.</p>
    <div class="row">
      <button
        class={['pill', ask.operation === 'revoke' ? 'danger' : 'primary']}
        disabled={busy}
        onclick={() => ask && key(ask.product, ask.operation)}>Confirm</button
      ><button class="pill" disabled={busy} onclick={() => (ask = null)}>Cancel</button>
    </div>
  </Dialog>
{/if}

<style>
  .key {
    border: 1px solid var(--line);
    background:
      linear-gradient(112deg, color-mix(in srgb, var(--product) 4%, transparent), transparent 65%),
      var(--panel);
    border-radius: 20px;
    padding: clamp(14px, 2.1vw, 22px);
    gap: 14px;
    transition:
      transform var(--motion),
      border-color var(--quick),
      box-shadow var(--motion);
  }
  .key:is(:hover, :focus-within) {
    border-color: color-mix(in srgb, var(--product) 30%, transparent);
    box-shadow: 0 10px 24px #0002;
  }
  h3 {
    color: var(--product);
  }
  .key-value {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    background: var(--page);
    border: 1px solid var(--line);
    border-radius: 15px;
    padding: 9px 10px 9px 16px;
    transition:
      border-color var(--quick),
      transform var(--motion);
  }
  .key-value:is(:hover, :focus-within) {
    border-color: color-mix(in srgb, var(--product) 38%, transparent);
  }
  .key-value .row {
    flex: none;
    gap: 6px;
  }
  .key-value .bubble:hover {
    color: var(--product);
  }
  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) {
    .key:is(:hover, :focus-within) {
      transform: translateY(-2px) scale(1.008);
    }
    .key-value:is(:hover, :focus-within) {
      transform: scale(1.012);
    }
  }
  @media (max-width: 540px) {
    .key-value {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 10px;
      padding: 14px;
    }
    .key-value .row {
      justify-self: end;
    }
  }
  .key-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 14px;
  }
  code {
    color: var(--text);
    font: 500 13px/1.6 var(--mono);
    user-select: all;
    min-width: 0;
  }
</style>
