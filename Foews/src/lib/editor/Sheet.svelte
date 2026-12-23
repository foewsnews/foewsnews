<script lang="ts">
  import { tick } from 'svelte'
  let {
    value = $bindable(),
    label,
    placeholder,
    style,
    problem
  }: {
    value: string
    label: string
    placeholder: string
    style: 'title' | 'summary' | 'body'
    problem?: string
  } = $props()
  let area: HTMLTextAreaElement
  function autosize() {
    if (!area) return
    area.style.height = 'auto'
    area.style.height = area.scrollHeight + 3 + 'px'
  }
  $effect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== width) {
        width = entry.contentRect.width
        autosize()
      }
    })
    let width = 0
    observer.observe(area)
    return () => observer.disconnect()
  })
  $effect(() => {
    if (value !== undefined) tick().then(autosize)
  })
</script>

<div>
  <textarea
    rows="1"
    class={style}
    bind:this={area}
    bind:value
    aria-label={label}
    {placeholder}
    aria-invalid={!!problem}
    spellcheck="true"
  ></textarea>
  {#if problem}<span class="error">{problem}</span>{/if}
</div>

<style>
  textarea,
  textarea:is(:focus, :hover) {
    border: 1px solid transparent;
    box-shadow: none;
    background: none;
    resize: none;
    min-height: 0;
    overflow: hidden;
    border-radius: 8px;
    padding: 5px 8px;
    line-height: 1.6;
    font-size: 18px;
    caret-color: var(--rose);
  }
  textarea.title {
    font-size: clamp(34px, 4.2vw, 52px);
    font-weight: 655;
    letter-spacing: -0.05em;
    line-height: 1.15;
  }
  textarea.summary {
    font-size: clamp(18px, 2.1vw, 22px);
    line-height: 1.55;
    letter-spacing: -0.019em;
    color: #d9dae4;
  }
  textarea.body {
    min-height: 220px;
    line-height: 1.8;
  }
  textarea:focus-visible {
    background: #ffffff03;
  }
  textarea::placeholder {
    color: #9395a3;
  }
  .error {
    margin: 4px 8px;
  }
  @media (max-width: 600px) {
    textarea.body {
      min-height: 180px;
      font-size: 17px;
    }
  }
</style>
