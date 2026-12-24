<script lang="ts">
  import Eye from '@lucide/svelte/icons/eye'
  import EyeOff from '@lucide/svelte/icons/eye-off'
  import Feedback from '../ui/Feedback.svelte'
  let {
    value = $bindable(''),
    id,
    label,
    creating = false,
    error,
    clear,
    disabled = false
  }: {
    value: string
    id: string
    label: string
    creating?: boolean
    error?: string
    clear: () => void
    disabled?: boolean
  } = $props()
  let shown = $state(false)
</script>

<div class="field">
  <label for={id}>{label}</label>
  <div class="secret">
    <input
      {id}
      name="password"
      type={shown ? 'text' : 'password'}
      bind:value
      autocomplete={creating ? 'new-password' : 'current-password'}
      maxlength="256"
      autocapitalize="off"
      spellcheck="false"
      aria-invalid={!!error}
      aria-describedby={error ? id + '-error' : undefined}
      {disabled}
      oninput={clear}
    />
    <button
      class="reveal"
      type="button"
      aria-label={(shown ? 'Hide ' : 'Show ') + label.toLowerCase()}
      aria-pressed={shown}
      onclick={() => (shown = !shown)}
      {disabled}
    >
      {#if shown}<EyeOff size={17} />{:else}<Eye size={17} />{/if}
    </button>
  </div>
  <Feedback id={id + '-error'} message={error} />
</div>

<style>
  .secret {
    position: relative;
  }
  input {
    padding-right: 46px;
  }
  .reveal {
    display: grid;
    place-items: center;
    position: absolute;
    inset: 0 2px 0 auto;
    width: 42px;
    border-radius: 12px;
    color: var(--subtle);
  }
  .reveal:hover {
    color: var(--rose);
  }
</style>
