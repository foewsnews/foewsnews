<script lang="ts">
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
  let busy = $state(false),
    message = $state(''),
    error = $state('')
  const timers = new Map<Product, ReturnType<typeof setTimeout>>()
  function hide(product: Product) {
    clearTimeout(timers.get(product))
    delete secrets[product]
  }
  function hideAll() {
    products.forEach(hide)
  }
  onDestroy(hideAll)
  async function key(product: Product, operation: 'reveal' | 'rotate' | 'revoke') {
    if (busy) return
    error = ''
    message = ''
    busy = true
    hide(product)
    const outcome = await send({ kind: 'key', product, operation })
    if (!outcome.ok) error = outcome.errors.form
    else if (operation === 'reveal') {
      secrets[product] = outcome.key
      timers.set(
        product,
        setTimeout(() => hide(product), 30000)
      )
    } else message = product + (operation === 'rotate' ? ' key generated.' : ' key revoked.')
    busy = false
    ask = null
  }
  async function copy(product: Product) {
    const value = secrets[product]
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      message = 'Key copied.'
    } catch {
      error = 'Select the key and copy it manually.'
    }
  }
</script>

<svelte:window onblur={hideAll} />
<section class="panel stack">
  <h2>API keys</h2>
  <p class="small">Each tool has its own key. Replacing one leaves the other working.</p>
  {#each products as product (product)}
    <div class="key stack tight">
      <h3 class="mono">{product}</h3>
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
  {#if message}<span class="good small" role="status">{message}</span>{/if}
  {#if error}<span class="notice" role="alert">{error}</span>{/if}
</section>
{#if ask}
  <Dialog label="Change API key" art="transistor" close={() => (ask = null)}>
    <h2>{ask.operation === 'rotate' ? 'Replace' : 'Revoke'} the {ask.product} key?</h2>
    <p>Anything using the old key will stop working immediately.</p>
    <div class="row">
      <button class="pill danger" disabled={busy} onclick={() => ask && key(ask.product, ask.operation)}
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
