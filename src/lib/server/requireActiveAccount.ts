import { redirect } from '@sveltejs/kit'
import { access, type Viewer } from '../domain'

export async function requireActiveAccount({ parent }: { parent: () => Promise<{ viewer: Viewer }> }) {
  const { viewer } = await parent()
  if (access(viewer).readOnly) redirect(303, '/account')
  return {}
}
