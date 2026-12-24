<script lang="ts">
  import { tick, onMount } from 'svelte'

  let {
    value = $bindable(''),
    invalid,
    disabled,
    clear
  }: {
    value: string
    invalid: boolean
    disabled: boolean
    clear: () => void
  } = $props()
  let input: HTMLInputElement
  let start = $state(0)
  let end = $state(0)
  let focused = $state(false)
  const digits = Array.from({ length: 6 }, (_, i) => i)

  function selection() {
    start = input.selectionStart ?? 0
    end = input.selectionEnd ?? start
  }
  export function focus(select = false) {
    input.focus({ preventScroll: true })
    if (select) input.select()
    selection()
  }
  function update() {
    clear()
    const offset = input.selectionStart ?? input.value.length
    const next = input.value.replace(/[^0-9]/g, '').slice(0, 6)
    const position = input.value.slice(0, offset).replace(/[^0-9]/g, '').length
    value = next
    input.value = next
    input.setSelectionRange(position, position)
    selection()
  }
  function paste(event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text')?.trim()
    if (!text) return
    event.preventDefault()
    const numbers = text.replace(/[\s-]/g, '')
    if (!/^[0-9]{1,6}$/.test(numbers)) return
    if (numbers.length === 6) input.value = numbers
    else input.setRangeText(numbers, input.selectionStart ?? 0, input.selectionEnd ?? 0, 'end')
    update()
  }
  function point(event: MouseEvent) {
    if (!event.detail || disabled || input.selectionStart !== input.selectionEnd) return
    const box = input.getBoundingClientRect()
    const index = Math.max(
      0,
      Math.min(value.length, Math.floor(((event.clientX - box.left) * 6) / box.width))
    )
    input.setSelectionRange(index, Math.min(value.length, index + 1))
    selection()
  }
  onMount(() => {
    tick().then(() => {
      if (input?.isConnected) focus()
    })
  })
</script>

<div class="cells" class:invalid>
  {#each digits as i (i)}
    <span
      aria-hidden="true"
      class:filled={!!value[i]}
      class:active={focused && (end > start ? i >= start && i < end : i === Math.min(start, 5))}
      >{value[i] ?? ''}</span
    >
  {/each}
  <input
    bind:this={input}
    aria-label="Six-digit verification code"
    aria-invalid={invalid}
    aria-describedby="code-hint code-error"
    name="code"
    type="text"
    inputmode="numeric"
    autocomplete="one-time-code"
    pattern="[0-9]{6}"
    maxlength="6"
    {value}
    readonly={disabled}
    oninput={update}
    onpaste={paste}
    onselect={selection}
    onkeyup={selection}
    onclick={point}
    onfocus={() => {
      focused = true
      selection()
    }}
    onblur={() => (focused = false)}
  />
</div>

<style>
  .cells {
    position: relative;
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: clamp(5px, 1.8vw, 10px);
  }
  .cells input {
    position: absolute;
    inset: 0;
    height: 100%;
    opacity: 0;
    cursor: text;
    padding: 0;
    font: 500 24px/1 var(--mono);
  }
  span {
    display: grid;
    place-items: center;
    position: relative;
    width: 100%;
    height: clamp(48px, 14vw, 66px);
    border-radius: clamp(11px, 3vw, 16px);
    border: 1px solid var(--hover);
    background: color-mix(in srgb, var(--page) 75%, transparent);
    font: 500 clamp(21px, 5vw, 26px)/1 var(--mono);
    transition:
      background var(--quick),
      border-color var(--quick),
      box-shadow var(--quick),
      transform var(--motion);
  }
  span.filled {
    background: var(--surface);
    border-color: color-mix(in srgb, var(--aqua) 38%, transparent);
  }
  span.active {
    border-color: var(--aqua);
    box-shadow: 0 0 0 3px #83e5ed18;
    transform: translateY(-2px);
  }
  span.active:empty::after {
    content: '';
    width: 2px;
    height: 20px;
    border-radius: 2px;
    background: var(--rose);
    animation: blink 1.2s ease-in-out infinite;
  }
  .cells.invalid {
    border-radius: 14px;
    box-shadow: none !important;
  }
  .cells.invalid span {
    border-color: var(--red);
  }
  @keyframes blink {
    50% {
      opacity: 0.15;
    }
  }
</style>
