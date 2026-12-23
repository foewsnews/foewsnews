<script lang="ts">
  import Feedback from '../ui/Feedback.svelte'
  import { untrack } from 'svelte'
  import { plans, type Viewer, type Issues } from '../domain'
  import { send } from '../client'
  import Dialog from '../ui/Dialog.svelte'
  import { billingSchema, issues, formatExpiry } from '../validate'
  let {
    tier,
    user,
    close,
    success
  }: { tier: 'originals' | 'pro'; user: Viewer; close: () => void; success: () => void } = $props()
  let billing = $state({
    name: untrack(() => user.name),
    email: untrack(() => user.email),
    card: '',
    expiry: '',
    cvc: ''
  })
  let busy = $state(false),
    attempted = $state(false),
    message = $state('')
  let touched = $state<Record<string, boolean>>({})
  const result = $derived(billingSchema.safeParse(billing))
  const errors: Issues = $derived(result.success ? {} : issues(result.error))
  function problem(id: string) {
    return attempted || touched[id] ? errors[id] : undefined
  }
  async function checkout(e: SubmitEvent) {
    e.preventDefault()
    attempted = true
    if (busy || !result.success) return
    message = ''
    busy = true
    const response = await send({ kind: 'membership', tier, payment: 'test-card' })
    busy = false
    if (response.ok) success()
    else message = response.errors.form
  }
  function fill() {
    billing.card = '4242 4242 4242 4242'
    billing.expiry = '12/' + String(new Date().getFullYear() + 3).slice(-2)
    billing.cvc = '123'
  }
</script>

<Dialog
  label="Checkout"
  art={tier === 'pro' ? 'coil' : 'orchid'}
  close={() => {
    if (!busy) close()
  }}
>
  <h2>Foews {plans[tier].name}</h2>
  <p class="small">Use the test card only. No money changes hands.</p>
  <form onsubmit={checkout} class="stack" autocomplete="off" novalidate>
    <label class="field"
      ><span>Billing name</span><input
        aria-label="Billing name"
        aria-describedby={problem('name') ? 'billing-name' : undefined}
        bind:value={billing.name}
        onblur={() => (touched.name = true)}
        aria-invalid={!!problem('name')}
      /><Feedback id="billing-name" message={problem('name')} /></label
    >
    <label class="field"
      ><span>Billing email</span><input
        aria-label="Billing email"
        aria-describedby={problem('email') ? 'billing-email' : undefined}
        type="email"
        bind:value={billing.email}
        aria-invalid={!!problem('email')}
        onblur={() => (touched.email = true)}
      /><Feedback id="billing-email" message={problem('email')} /></label
    >
    <button class="pill fill" type="button" onclick={fill}>Fill test card</button>
    <label class="field"
      ><span>Card number</span><input
        aria-label="Card number"
        aria-describedby={problem('card') ? 'billing-card' : undefined}
        inputmode="numeric"
        placeholder="4242 4242 4242 4242"
        autocomplete="off"
        bind:value={billing.card}
        aria-invalid={!!problem('card')}
        onblur={() => (touched.card = true)}
      /><Feedback id="billing-card" message={problem('card')} /></label
    >
    <div class="dates">
      <label class="field"
        ><span>Expiry</span><input
          aria-label="Expiry"
          aria-describedby={problem('expiry') ? 'billing-expiry' : undefined}
          placeholder="MM/YY"
          inputmode="numeric"
          autocomplete="off"
          value={billing.expiry}
          oninput={(e) => {
            billing.expiry = formatExpiry(
              e.currentTarget.value,
              e instanceof InputEvent && e.inputType.startsWith('delete')
            )
            e.currentTarget.value = billing.expiry
          }}
          onblur={() => (touched.expiry = true)}
          aria-invalid={!!problem('expiry')}
        /><Feedback id="billing-expiry" message={problem('expiry')} /></label
      >
      <label class="field"
        ><span>CVC</span><input
          aria-label="CVC"
          aria-describedby={problem('cvc') ? 'billing-cvc' : undefined}
          inputmode="numeric"
          type="password"
          placeholder="123"
          autocomplete="off"
          bind:value={billing.cvc}
          aria-invalid={!!problem('cvc')}
          onblur={() => (touched.cvc = true)}
        /><Feedback id="billing-cvc" message={problem('cvc')} /></label
      >
    </div>
    {#if user.tier === 'pro'}<Feedback
        tone="warning"
        message="Switching plans will revoke both Pro keys."
      />{/if}
    <Feedback {message} />
    <button type="submit" class="pill primary" disabled={busy}
      >{user.tier === 'free' ? 'Subscribe' : 'Switch plan'} · {plans[tier].price}/month</button
    >
  </form>
</Dialog>

<style>
  .dates {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 13px;
  }
  .fill {
    align-self: flex-start;
    color: var(--aqua);
  }
</style>
