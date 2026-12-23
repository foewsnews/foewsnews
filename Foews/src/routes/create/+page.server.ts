import { redirect } from '@sveltejs/kit'
import { access } from '$lib/domain'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = async ({ parent }) => {
  const { viewer } = await parent()
  if (access(viewer).readOnly) redirect(303, '/account')
  return {}
}
