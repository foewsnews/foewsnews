<script lang="ts">
  import Feedback from './Feedback.svelte'
  import Paperclip from '@lucide/svelte/icons/paperclip'
  import X from '@lucide/svelte/icons/x'
  import { limit, attachmentLimitMB, attachmentLimitMessage } from '../domain'
  let {
    files = $bindable(),
    used = 0,
    strict = false
  }: { files: File[]; used?: number; strict?: boolean } = $props()
  let picker: HTMLInputElement
  let message = $state('')
  let warning = $state(false)
  const total = $derived(used + files.reduce((sum, file) => sum + file.size, 0))
  function add() {
    const incoming = Array.from(picker.files ?? [])
    picker.value = ''
    message = ''
    warning = false
    if (total + incoming.reduce((sum, f) => sum + f.size, 0) > limit) {
      message = attachmentLimitMessage
      return
    }
    const list = [...files]
    for (const file of incoming) {
      if (list.some((f) => f.name.toLowerCase() === file.name.toLowerCase() && f.size === file.size)) {
        warning = !strict
        message = strict ? 'That file is already attached. Choose another.' : 'This file appears twice.'
        if (strict) continue
      }
      list.push(file)
    }
    files = list
  }
</script>

<div class="stack tight">
  <input hidden type="file" aria-label="Choose files" multiple bind:this={picker} onchange={add} />
  <div class="row">
    <button
      class={['pill', { invalid: !!message && !warning }]}
      type="button"
      onclick={() => picker.click()}><Paperclip size={15} />Attach files</button
    >
    <span class="small dim"
      >{total ? (total / 1048576).toFixed(2) + ' / ' : ''}{attachmentLimitMB} MB total</span
    >
  </div>
  <Feedback {message} tone={warning ? 'warning' : 'error'} />
  {#each files as file, i (i)}
    <button
      class="item"
      type="button"
      aria-label={'Remove ' + file.name}
      onclick={() => {
        files = files.filter((_, index) => i !== index)
        message = ''
      }}><span>{file.name}</span><X size={15} /></button
    >
  {/each}
</div>

<style>
  input[hidden] {
    display: none;
  }
  .item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 9px;
    min-width: 0;
    padding: 8px 13px;
    border-radius: 11px;
    border: 1px solid var(--line);
    font-size: 13px;
    text-align: left;
  }
  .item:hover {
    color: var(--red);
  }
</style>
