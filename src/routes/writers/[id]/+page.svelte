<script lang="ts">
  import Edition from '$lib/reading/Edition.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
</script>

<div class="back"><a class="pill" href="/writers">All writers</a></div>
<Edition {data} writer={data.writer} />

<style>
  .back {
    margin-bottom: 16px;
  }
</style>
