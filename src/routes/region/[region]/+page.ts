import { error } from '@sveltejs/kit'
import { regions } from '$lib/catalog'
import type { PageLoad } from './$types'
export const load: PageLoad = ({ params }) => {
  if (!Object.hasOwn(regions, params.region) || params.region === 'global')
    error(404, 'Unknown region.')
  return { region: params.region }
}
