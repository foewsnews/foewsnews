<script lang="ts">
  import { access } from '$lib/domain'
  import Hero from '$lib/ui/Hero.svelte'
  import Feed from '$lib/reading/Feed.svelte'
  import Teasers from '$lib/membership/Teasers.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
  const originals = $derived(data.stories.filter((a) => a.region === 'originals'))
  const caps = $derived(access(data.viewer))
</script>

<svelte:head><title>Originals • Foews</title></svelte:head>
<Hero
  title="Foews Originals"
  section="originals"
  subtitle="Investigations and interviews from the Foews editorial team."
/>
<div class="section">
  {#if caps.originals}
    <Feed stories={originals} user={data.viewer} seed={data.seed} ads={false} />
  {:else if !caps.readOnly}
    <div class="panel row">
      <h2>Read every Original</h2>
      <a class="pill primary" href="/membership">From €1.99 a month</a>
    </div>
    <Teasers stories={data.stories} />
  {:else}
    <p class="restricted-note">Originals are unavailable while this account is restricted.</p>
  {/if}
</div>

<style>
  .panel {
    justify-content: space-between;
    gap: 18px;
  }
  .restricted-note {
    padding: 18px 0;
    font-size: 13px;
  }
</style>
