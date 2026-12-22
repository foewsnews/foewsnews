<script lang="ts">
  import Edition from '$lib/reading/Edition.svelte'
  import type { PageProps } from './$types'
  let { data }: PageProps = $props()
</script>

<Edition {data} region={data.region} />
