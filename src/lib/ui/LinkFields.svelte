<script lang="ts">
  import Feedback from './Feedback.svelte'
  import { linkErrors, repeatedLink } from '../validate'
  let {
    values = $bindable(),
    required = false,
    attempted = false
  }: { values: string[]; required?: boolean; attempted?: boolean } = $props()
  const id = $props.id()
  let touched = $state([false, false, false])
  const problems = $derived(
    linkErrors(values, required).map((p, i) => (attempted || touched[i] || p === repeatedLink ? p : ''))
  )
</script>

<div class="links">
  {#each values as _, i (i)}
    <div>
      <label for={id + i} class="sr">{required ? 'Source' : 'Link'} {i + 1}</label>
      <input
        id={id + i}
        aria-describedby={problems[i] ? id + 'error' + i : undefined}
        type="url"
        autocomplete="off"
        spellcheck="false"
        bind:value={values[i]}
        placeholder={(required ? 'Source ' : 'Link ') + (i + 1) + ' · https://'}
        aria-invalid={!!problems[i]}
        onblur={() => (touched[i] = true)}
      />
      <Feedback id={id + 'error' + i} message={problems[i]} />
    </div>
  {/each}
</div>

<style>
  .links {
    display: grid;
    grid-template-columns: 1fr;
    gap: 9px;
    min-width: 0;
  }
  .links > div {
    min-width: 0;
    display: grid;
    gap: 5px;
  }
  input {
    font-size: 14px;
  }
  @media (max-width: 760px) {
    input {
      font-size: 16px;
    }
  }
</style>
