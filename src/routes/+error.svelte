<script lang="ts">
  import { page } from '$app/state'
</script>

<svelte:head><title>Foews • {page.status}</title></svelte:head>
<div class="empty">
  <h1>{page.error?.message || 'Something went wrong.'}</h1>
  <a class="pill" href="/">Back to World</a>
</div>
