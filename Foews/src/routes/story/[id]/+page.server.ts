import { error, redirect } from '@sveltejs/kit'
import { access } from '$lib/domain'
import type { PageServerLoad } from './$types'
export const load: PageServerLoad = async ({ params, locals, parent, depends }) => {
  depends('foews:overview')
  const id = Number(params.id)
  const article = await locals.newsroom.read(id)
  if (!article) {
    const overview = await parent()
    if (overview.stories.some((s) => s.id === id && s.region === 'originals')) {
      if (access(overview.viewer).readOnly) redirect(303, '/account')
      redirect(303, '/membership?story=' + id)
    }
    error(404, 'This story is unavailable.')
  }
  return { article }
}
