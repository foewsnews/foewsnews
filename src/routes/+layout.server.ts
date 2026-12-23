import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = ({ locals, depends, url }) => {
  depends('foews:overview')
  const path = url.pathname.replace(/\/+$/, '')
  return locals.newsroom.overview({
    includeDirectory: path === '/writers',
    includePersonas: path === '/settings'
  })
}
