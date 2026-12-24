<script lang="ts">
  import Check from '@lucide/svelte/icons/check'
  import { passwordRules } from '../validate'
  let { value }: { value: string } = $props()
</script>

<div class="criteria">
  {#each passwordRules as rule (rule.label)}
    {@const met = rule.test(value)}
    <span class:met
      ><Check size={12} aria-hidden="true" /><span class="sr">{met ? 'Met. ' : 'Required. '}</span
      >{rule.label}</span
    >
  {/each}
</div>

<style>
  .criteria {
    display: flex;
    flex-wrap: wrap;
    gap: 7px 12px;
  }
  .criteria > span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--muted);
    font-size: 12px;
    transition: color var(--quick);
  }
  .criteria :global(svg) {
    opacity: 0.3;
  }
  .criteria > span.met {
    color: var(--green);
  }
  .criteria .met :global(svg) {
    opacity: 1;
  }
</style>
