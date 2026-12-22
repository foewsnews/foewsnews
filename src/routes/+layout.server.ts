import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = ({ locals, depends }) => {
  depends('foews:overview')
  return locals.newsroom.overview()
}
