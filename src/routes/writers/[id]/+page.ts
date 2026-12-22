import { error } from '@sveltejs/kit'
import type { PageLoad } from './$types'
export const load: PageLoad = async ({ parent, params }) => {
  const data = await parent()
  const writer = [...data.stories, ...data.deleted].find((a) => a.writer.id === params.id)?.writer
  if (!writer) error(404, 'This writer has no published posts.')
  return { writer }
}
