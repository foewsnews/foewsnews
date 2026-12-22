import { randomBytes } from 'node:crypto'
import type { Handle } from '@sveltejs/kit'
import { Workspace } from '$lib/server/repository'
import { localNewsroom } from '$lib/server/prototype'

export const handle: Handle = async ({ event, resolve }) => {
  let session = event.cookies.get('foews')
  if (!session || !/^[a-f0-9]{64}$/.test(session)) {
    session = randomBytes(32).toString('hex')
    event.cookies.set('foews', session, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: event.url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 90
    })
  }
  event.locals.newsroom = localNewsroom(new Workspace(session))
  const response = await resolve(event)
  if (response.status === 200) response.headers.set('cache-control', 'private, no-store')
  return response
}
