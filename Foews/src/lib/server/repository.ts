import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID, randomInt, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import fixtures from './fixtures.json'
import {
  roleNames,
  type Article,
  type Identity,
  type Product,
  type Role,
  type Tier,
  type Writer,
  type Attachment
} from '../domain'
import { rolesFor } from './roles'
import { suspendMembership, type SuspendedMembership } from './membership'

const derive = promisify(scrypt)
export async function encodePassword(value: string, salt = randomBytes(16).toString('hex')) {
  const hash = (await derive(value, salt, 64)) as Buffer
  return salt + '.' + hash.toString('hex')
}
export async function passwordMatches(value: string, encoded: string) {
  const [salt] = encoded.split('.')
  return timingSafeEqual(Buffer.from(await encodePassword(value, salt)), Buffer.from(encoded))
}

export type Account = Identity & {
  id: string
  login: string
  label: string
  tier: Tier
  liked: number[]
  hash: string
  compact: boolean
  excerpts: boolean
  keys: Partial<Record<Product, string>>
  reports: number[]
  roles: Role[]
  suspendedMembership?: SuspendedMembership
}
export type Entry = Omit<Article, 'writer' | 'liked'> & { by: string; created?: number }
export type State = {
  active: string
  authors: Record<string, Writer>
  accounts: Record<string, Account>
  posts: Entry[]
  reports: { story: number; text: string }[]
  seed: number
}
async function ensureAuthorAccounts(state: State): Promise<boolean> {
  const existingHash = Object.values(state.accounts)[0]?.hash
  const sharedHash = existingHash ?? (await encodePassword('Foews!Reader42'))
  let changed = false

  for (const author of Object.values(state.authors)) {
    if (Object.hasOwn(state.accounts, author.id)) continue

    const addressId = author.id.toLowerCase().replace(/[^a-z0-9._-]/g, '-')
    const email = `${addressId}@example.com`
    const roles: Role[] = author.guest ? ['guest'] : []

    state.accounts[author.id] = {
      id: author.id,
      login: email,
      label: 'Reader',
      email,
      name: author.name,
      avatar: author.avatar,
      country: '',
      phone: '',
      tier: 'free',
      roles,
      hash: sharedHash,
      keys: {},
      liked: [],
      compact: false,
      excerpts: true,
      reports: []
    }
    author.guest = roles.includes('guest')
    changed = true
  }

  return changed
}

async function initialize(): Promise<State> {
  const authors = Object.fromEntries(
    structuredClone(fixtures.authors as Writer[]).map((w) => [w.id, w])
  )
  const members = [
    ['alex-morgan', 'alex.morgan@example.com', 'Reader'],
    ['maya-chen', 'maya.chen@example.com', 'Administrator'],
    ['elena-fischer', 'elena.fischer@example.com', 'Verifier'],
    ['jordan-blake', 'jordan.blake@example.com', 'Guest'],
    ['dave-wilson', 'admin@foews.example', 'Administrator + Verifier'],
    ['theo-park', 'banned@foews.example', 'Read only']
  ]
  const hash = await encodePassword('Foews!Reader42')
  const accounts: Record<string, Account> = {}
  for (const [id, login, label] of members) {
    accounts[id] = {
      id,
      login,
      label,
      email: login,
      name: authors[id].name,
      avatar: authors[id].avatar,
      country: '',
      phone: '',
      tier: 'free',
      roles: rolesFor(login),
      hash,
      keys: {},
      liked: [],
      compact: false,
      excerpts: true,
      reports: []
    }
  }
  for (const person of Object.values(authors))
    if (accounts[person.id])
      person.guest =
        accounts[person.id].roles.includes('guest') && !accounts[person.id].roles.includes('banned')
  return {
    active: members[0][0],
    authors,
    accounts,
    posts: structuredClone(fixtures.stories as Entry[]),
    reports: [],
    seed: randomInt(1_000_000)
  }
}
type Commit<T> = { result: T; save?: boolean }
const queue = new Map<string, Promise<void>>()
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT'

export class Workspace {
  private root: string
  constructor(
    session: string,
    dir =
      process.env.FOEWS_DATA_DIR ||
      join(process.env.VERCEL === '1' ? tmpdir() : homedir(), '.foews', 'v1')
  ) {
    if (!/^[a-f0-9]{64}$/.test(session)) throw new Error('Invalid workspace')
    this.root = join(dir, session)
  }
  async transaction<T>(fn: (state: State) => Promise<Commit<T>>): Promise<T> {
    const run = async () => {
      await mkdir(this.root, { recursive: true, mode: 0o700 })
      const file = join(this.root, 'state.json')
      let state: State
      let fresh = false
      let migrated = false
      try {
        state = JSON.parse(await readFile(file, 'utf-8'))
        for (const account of Object.values(state.accounts)) {
          if (!Array.isArray(account.roles)) {
            account.roles = rolesFor(account.login)
            migrated = true
          }
          const label = account.roles.map((role) => roleNames[role]).join(' + ') || 'Reader'
          if (account.label !== label) {
            account.label = label
            migrated = true
          }
          const author = state.authors[account.id]
          const banned = account.roles.includes('banned')
          const guest = account.roles.includes('guest') && !banned
          if (author && author.guest !== guest) {
            author.guest = guest
            migrated = true
          }
          if (banned && suspendMembership(account)) migrated = true
        }
      } catch (error) {
        if (!missing(error)) throw error
        fresh = true
        state = await initialize()
      }
      migrated = (await ensureAuthorAccounts(state)) || migrated
      const { result, save } = await fn(state)
      if (save || fresh || migrated) {
        const temp = file + '.' + randomUUID()
        try {
          await writeFile(temp, JSON.stringify(state), { mode: 0o600 })
          await rename(temp, file)
        } finally {
          await rm(temp, { force: true })
        }
      }
      return result
    }
    const task = (queue.get(this.root) ?? Promise.resolve()).then(run)
    const tail = task.then(
      () => {},
      () => {}
    )
    queue.set(this.root, tail)
    try {
      return await task
    } finally {
      if (queue.get(this.root) === tail) queue.delete(this.root)
    }
  }
  async attach(files: File[]): Promise<Attachment[]> {
    const attachments: Attachment[] = []
    for (const file of files) {
      const id = randomUUID()
      await writeFile(join(this.root, id), new Uint8Array(await file.arrayBuffer()), {
        flag: 'wx',
        mode: 0o600
      })
      attachments.push({
        id,
        name: file.name.replace(/[\x00-\x1f\x7f/\\]/g, '_').slice(0, 200) || 'download',
        size: file.size
      })
    }
    return attachments
  }
  async bytes(attachment: Attachment) {
    const bytes = await readFile(join(this.root, attachment.id))
    return { name: attachment.name, bytes: new Uint8Array(bytes) }
  }
}
