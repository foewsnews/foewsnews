import type { Art } from './art'

export type Tier = 'free' | 'originals' | 'pro'
export const products = ['quotidiano', 'giornalista'] as const
export type Product = (typeof products)[number]
export const roleOptions = ['admin', 'checker', 'guest', 'banned'] as const
export type Role = (typeof roleOptions)[number]
export type Topic = { id: string; name: string }
export type Identity = { name: string; email: string; country: string; phone: string; avatar: Art }
export type Writer = { id: string; name: string; avatar: Art; guest: boolean }
export type AdminPersona = {
  id: string
  name: string
  avatar: Art
  roles: Role[]
}
export type Preferences = { compact: boolean; excerpts: boolean }
export type Viewer = Identity &
  Preferences & {
    id: string | null
    roles: Role[]
    tier: Tier
    keys: Record<Product, boolean>
  }
export type Attachment = { id: string; name: string; size: number }
export type Evidence = { verifier: string; date: string; links: string[]; files: Attachment[] }
export type Story = {
  id: number
  title: string
  excerpt: string
  region: string
  topic: string
  topicLabel: string
  writer: Writer
  team: string
  published: string
  readTime: string
  likes: number
  liked: boolean
  deleted: boolean
  cover: Art
  verification: Evidence | null
  files: Attachment[]
  resources: string[]
}
export type Article = Story & { body: string[] }
export type Overview = {
  viewer: Viewer
  demo?: { passwordSuffix?: string }
  stories: Story[]
  deleted: Story[]
  personas?: { id: string; name: string; roles: Role[] | null }[]
  managedAccounts?: AdminPersona[]
  seed: number
  edition: string
}
export type Issues = Record<string, string>
export type Factor = 'email' | 'phone'
export type CodeStep = {
  kind: 'code'
  token: string
  channel: Factor
  destination: string
  demoSuffix?: string
  resendAt: number
  expiresAt: number
}
export type ResetStep = { kind: 'reset'; token: string }
export type AuthStep = CodeStep | ResetStep | { kind: 'help' }
export type Outcome =
  | { ok: true; id?: number; key?: string; step?: AuthStep }
  | { ok: false; errors: Issues; limited?: boolean; ended?: boolean }

export function access(user: Pick<Viewer, 'id' | 'roles' | 'tier'>) {
  const signedIn = !!user.id
  const banned = signedIn && user.roles.includes('banned')
  const readOnly = !signedIn || banned
  const guest = !readOnly && user.roles.includes('guest')
  const admin = !readOnly && user.roles.includes('admin')
  const checker = !readOnly && user.roles.includes('checker')
  const originals = !readOnly && (admin || guest || user.tier !== 'free')
  const tools = !readOnly && user.tier === 'pro'
  const promotion = !signedIn ? 'join' : banned || originals ? null : 'membership'
  return { signedIn, banned, readOnly, guest, admin, checker, originals, tools, promotion } as const
}

export function actionsFor(user: Viewer, story: Story) {
  const { admin, checker, readOnly, originals } = access(user)
  const own = user.id === story.writer.id
  const active = !readOnly && !story.deleted && (story.region !== 'originals' || originals)
  return {
    like: active,
    report: active && !own,
    verify: active && !own && checker && !story.verification,
    delete: active && (admin || own),
    restore: story.deleted && !readOnly && (admin || own)
  }
}

type DirectoryWriter = Writer & { member?: AdminPersona; published: boolean }

export function writersFor(stories: Story[], accounts: AdminPersona[] = []) {
  const writers = new Map<string, DirectoryWriter>()
  for (const { deleted, writer } of stories) {
    if (!deleted && !writers.has(writer.id)) writers.set(writer.id, { ...writer, published: true })
  }
  for (const member of accounts) {
    const { id, name, avatar, roles } = member
    writers.set(id, {
      id,
      name,
      avatar,
      guest: visibleRoles(roles).includes('guest'),
      member,
      published: writers.has(id)
    })
  }
  return [...writers.values()].sort((a, b) =>
    a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })
  )
}

export function groupWriters(writers: DirectoryWriter[], first: string, last: string) {
  const groups = new Map<string, DirectoryWriter[]>()
  const firstName = first.trim().toLowerCase()
  const lastName = last.trim().toLowerCase()
  for (const writer of writers) {
    const [given, ...rest] = writer.name.trim().toLowerCase().split(/\s+/)
    if (!given || !given.startsWith(firstName) || !rest.join(' ').startsWith(lastName)) continue
    const letter = given[0].toUpperCase()
    const group = groups.get(letter)
    if (group) group.push(writer)
    else groups.set(letter, [writer])
  }
  return [...groups]
}

export const plans = {
  originals: { name: 'Originals', price: '€1.99' },
  pro: { name: 'Pro', price: '€4.99' }
} as const
export const roster = ['Elena Fischer', 'Foews Fact-Check Team']
export const contact = 'contact@foews.com'
export const attachmentLimitMB = 10
export const limit = attachmentLimitMB * 1024 * 1024
export const attachmentLimitMessage = `Keep attachments within ${attachmentLimitMB} MB in total.`
export const noPermission =
  'This account is restricted from publishing, reactions, reports and member tools.'
export const roleNames: Record<Role, string> = {
  admin: 'Administrator',
  checker: 'Verifier',
  guest: 'Guest',
  banned: 'Banned'
}

export function visibleRoles(roles: readonly Role[]): Role[] {
  return roles.includes('banned') ? ['banned'] : roleOptions.filter((role) => roles.includes(role))
}
