import { randomBytes } from 'node:crypto'
import type { RequestEvent } from '@sveltejs/kit'
import type { Newsroom } from './port'
import { localNewsroom } from './prototype'
import { demoIdentity } from './auth/demo'
import { Workspace } from './repository'

type NewsroomFactory = (event: RequestEvent) => Newsroom | Promise<Newsroom>

export const createNewsroom: NewsroomFactory = ({ cookies, url }) => {
  let session = cookies.get('foews')
  if (!session || !/^[a-f0-9]{64}$/.test(session)) {
    session = randomBytes(32).toString('hex')
    cookies.set('foews', session, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 90
    })
  }
  return localNewsroom(new Workspace(session), demoIdentity)
}
