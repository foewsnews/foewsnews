<script lang="ts">
  import Eye from '@lucide/svelte/icons/eye'
  import EyeOff from '@lucide/svelte/icons/eye-off'
  import PasswordGuide from './PasswordGuide.svelte'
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
      aria-describedby={[error && id + '-error', creating && id + '-rules'].filter(Boolean).join(' ') ||
        undefined}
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
  <div class="validation"><Feedback id={id + '-error'} message={error} /></div>
</div>
{#if creating}
  <PasswordGuide id={id + '-rules'} {value} invalid={!!error} {disabled} />
{/if}

<style>
  .validation {
    font-size: 13px;
    min-height: 1.55em;
    margin-block: -5px -12px;
  }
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
