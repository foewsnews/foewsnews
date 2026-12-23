import type { Handle } from '@sveltejs/kit'
import { createNewsroom } from '$lib/server/newsroom'

export const handle: Handle = async ({ event, resolve }) => {
  event.locals.newsroom = await createNewsroom(event)
  const response = await resolve(event)
  if (response.status === 200) response.headers.set('cache-control', 'private, no-store')
  return response
}
