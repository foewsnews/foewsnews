import type { LayoutServerLoad } from './$types'
export const load: LayoutServerLoad = ({ locals, depends, url }) => {
  depends('foews:overview')
  return locals.newsroom.overview(url.pathname.replace(/\/+$/, '') === '/writers')
}
