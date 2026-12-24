import { mkdir, readFile, writeFile, rename, rm } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID, randomInt } from 'node:crypto'
import type { Pending } from './auth/state'
import fixtures from './fixtures.json'
import {
  access,
  type Article,
  type Identity,
  type Preferences,
  type Factor,
  type Product,
  type Role,
  type Tier,
  type Writer,
  type Attachment
} from '../domain'
import { roleLabel, rolesFor } from './roles'
import { suspendMembership, type SuspendedMembership } from './membership'

export type Account = Identity &
  Preferences & {
    id: string
    switchable: boolean
    verified: Factor[]
    label: string
    tier: Tier
    liked: number[]
    keys: Partial<Record<Product, string>>
    reports: number[]
    roles: Role[]
    suspendedMembership?: SuspendedMembership
  }
export type Entry = Omit<Article, 'writer' | 'liked'> & { by: string; created?: number }
export type State = {
  active: string | null
  preferences: Preferences
  pending?: Pending
  attempts?: number[]
  authors: Record<string, Writer>
  accounts: Record<string, Account>
  posts: Entry[]
  nextStoryId: number
  reports: { story: number; text: string }[]
  seed: number
}
export function createAccount(
  id: string,
  profile: Identity,
  roles: Role[],
  origin: 'persona' | 'member',
  preferences: Preferences
): Account {
  return {
    ...profile,
    ...preferences,
    id,
    roles,
    switchable: origin === 'persona',
    verified: [],
    label: roleLabel(roles),
    tier: 'free',
    keys: {},
    liked: [],
    reports: []
  }
}

function ensureAuthorAccounts(state: State): boolean {
  let changed = false
  for (const author of Object.values(state.authors)) {
    if (Object.hasOwn(state.accounts, author.id)) continue
    const addressId = author.id.toLowerCase().replace(/[^a-z0-9._-]/g, '-')
    const email = addressId + '@example.com'
    const roles: Role[] = author.guest ? ['guest'] : []
    state.accounts[author.id] = createAccount(
      author.id,
      {
        email,
        name: author.name,
        avatar: author.avatar,
        country: '',
        phone: ''
      },
      roles,
      'persona',
      defaults()
    )
    changed = true
  }
  return changed
}

function defaults(): Preferences {
  return { compact: false, excerpts: true }
}

function nextStoryId(posts: Entry[]) {
  return posts.reduce((next, post) => Math.max(next, post.id + 1), 1)
}

function initialize(): State {
  const authors = Object.fromEntries(
    structuredClone(fixtures.authors as Writer[]).map((w) => [w.id, w])
  )
  const members = [
    ['alex-morgan', 'alex.morgan@example.com'],
    ['maya-chen', 'maya.chen@example.com'],
    ['elena-fischer', 'elena.fischer@example.com'],
    ['jordan-blake', 'jordan.blake@example.com'],
    ['dave-wilson', 'admin@foews.example'],
    ['theo-park', 'banned@foews.example']
  ]
  const accounts: Record<string, Account> = {}
  for (const [id, email] of members) {
    const { name, avatar } = authors[id]
    accounts[id] = createAccount(
      id,
      { name, email, avatar, country: '', phone: '' },
      rolesFor(email),
      'persona',
      defaults()
    )
    authors[id].guest = access(accounts[id]).guest
  }
  accounts['maya-chen'].verified = ['email']
  Object.assign(accounts['dave-wilson'], {
    verified: ['email', 'phone'],
    country: '+1',
    phone: '202 555 0138'
  })
  const posts = structuredClone(fixtures.stories as Entry[])
  return {
    active: null,
    preferences: defaults(),
    authors,
    accounts,
    posts,
    nextStoryId: nextStoryId(posts),
    reports: [],
    seed: randomInt(1_000_000)
  }
}
type Commit<T> = { result: T; save?: boolean; discarded?: Attachment[] }
const queue = new Map<string, Promise<void>>()
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT'

export class Workspace {
  private root: string
  constructor(
    session: string,
    dir = process.env.FOEWS_DATA_DIR ||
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
        if (!Number.isSafeInteger(state.nextStoryId)) {
          state.nextStoryId = nextStoryId(state.posts)
          migrated = true
        }
        if (!state.preferences) {
          state.preferences = defaults()
          migrated = true
        }
        if (state.pending && state.pending.expiresAt <= Date.now()) {
          delete state.pending
          migrated = true
        }
        if (
          state.pending?.kind === 'code' &&
          state.pending.intent.kind === 'register' &&
          'hash' in state.pending.intent
        ) {
          delete state.pending.intent.hash
          migrated = true
        }
        for (const account of Object.values(state.accounts)) {
          if (typeof account.switchable !== 'boolean') {
            account.switchable = !('demo' in account) || account.demo === true
            migrated = true
          }
          if ('demo' in account) {
            delete account.demo
            migrated = true
          }
          if ('hash' in account) {
            delete account.hash
            migrated = true
          }
          if ('login' in account) {
            delete account.login
            migrated = true
          }
          if (!Array.isArray(account.verified)) {
            account.verified = []
            migrated = true
          }
          if (!Array.isArray(account.roles)) {
            account.roles = rolesFor(account.email)
            migrated = true
          }
          const label = roleLabel(account.roles)
          if (account.label !== label) {
            account.label = label
            migrated = true
          }
          const author = state.authors[account.id]
          const { guest, readOnly } = access(account)
          if (author && author.guest !== guest) {
            author.guest = guest
            migrated = true
          }
          if (readOnly && suspendMembership(account)) migrated = true
        }
      } catch (error) {
        if (!missing(error)) throw error
        fresh = true
        state = initialize()
      }
      migrated = ensureAuthorAccounts(state) || migrated
      const { result, save, discarded } = await fn(state)
      if (save || fresh || migrated) {
        const temp = file + '.' + randomUUID()
        try {
          await writeFile(temp, JSON.stringify(state), { mode: 0o600 })
          await rename(temp, file)
          if (discarded?.length) {
            await Promise.all(discarded.map((item) => rm(join(this.root, item.id), { force: true })))
          }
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
