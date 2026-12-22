<script lang="ts">
  import { unfold } from '../ui/motion'
  import Eye from '@lucide/svelte/icons/eye'
  import EyeOff from '@lucide/svelte/icons/eye-off'
  import Key from '@lucide/svelte/icons/key-round'
  import Check from '@lucide/svelte/icons/check'
  import { passwordRules } from '../validate'
  import { send } from '../client'
  import type { Issues } from '../domain'
  let open = $state(false),
    current = $state(''),
    next = $state(''),
    shown = $state([false, false])
  let errors = $state<Issues>({}),
    busy = $state(false),
    success = $state(false)
  function reset() {
    open = false
    current = ''
    next = ''
    errors = {}
    shown = [false, false]
  }
  async function change(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    busy = true
    const response = await send({ kind: 'password', current, next })
    if (response.ok) {
      reset()
      success = true
    } else errors = response.errors
    busy = false
  }
</script>

{#snippet reveal(i: number)}
  <button
    class="reveal"
    type="button"
    aria-label={(shown[i] ? 'Hide' : 'Show') + (i === 0 ? ' current' : ' new') + ' password'}
    aria-pressed={shown[i]}
    onclick={() => (shown[i] = !shown[i])}
  >
    {#if shown[i]}<EyeOff size={17} />{:else}<Eye size={17} />{/if}
  </button>
{/snippet}
<div class="password">
  <button
    class="trigger"
    aria-expanded={open}
    onclick={() => {
      if (open) reset()
      else {
        open = true
        success = false
      }
    }}><Key size={16} />Change password</button
  >
  {#if success}<div class="good small" role="status">Password changed.</div>{/if}
  {#if open}
    <form class="stack" transition:unfold novalidate onsubmit={change}>
      <div class="pair">
        <div class="field">
          <label for="current">Current password</label>
          <div class="secret">
            <input
              id="current"
              type={shown[0] ? 'text' : 'password'}
              bind:value={current}
              autocomplete="current-password"
              aria-invalid={!!errors.current}
              oninput={() => (errors.current = '')}
            />{@render reveal(0)}
          </div>
          {#if errors.current}<span class="error">{errors.current}</span>{/if}
        </div>
        <div class="field">
          <label for="next">New password</label>
          <div class="secret">
            <input
              id="next"
              type={shown[1] ? 'text' : 'password'}
              bind:value={next}
              autocomplete="new-password"
              aria-invalid={!!errors.next}
              oninput={() => (errors.next = '')}
            />{@render reveal(1)}
          </div>
          {#if errors.next}<span class="error">{errors.next}</span>{/if}
        </div>
      </div>
      <ul>
        {#each passwordRules as rule (rule.label)}
          <li class={{ good: rule.test(next) }}>
            {#if rule.test(next)}<Check size={14} />{:else}<span>·</span>{/if}{rule.label}
          </li>
        {/each}
      </ul>
      {#if errors.form}<div class="notice" role="alert">{errors.form}</div>{/if}
      <div class="row">
        <button type="submit" class="pill primary" disabled={busy}>Update password</button><button
          type="button"
          class="pill"
          onclick={reset}>Cancel</button
        >
      </div>
    </form>
  {/if}
</div>

<style>
  form {
    margin-top: 14px;
  }
  .pair,
  ul {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .trigger,
  .reveal,
  li {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: #c7c9d4;
  }
  li {
    transition: color 175ms;
  }
  .trigger {
    min-height: 34px;
  }
  .trigger:hover,
  .reveal:hover {
    color: var(--rose);
  }
  .secret {
    position: relative;
  }
  input {
    padding-right: 39px;
  }
  .reveal {
    position: absolute;
    inset: 0 2px 0 auto;
    justify-content: center;
    width: 39px;
  }
  ul {
    list-style: none;
    padding: 0;
    gap: 4px 13px;
  }
  li {
    font-size: 12px;
  }
  .good {
    color: var(--green);
  }
  li span {
    width: 14px;
    text-align: center;
  }
  @media (max-width: 550px) {
    .pair,
    ul {
      grid-template-columns: 1fr;
    }
  }
</style>
