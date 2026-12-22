import type { Art } from './art'

export const paidTiers = ['plus', 'pro'] as const
export const tiers = ['free', ...paidTiers] as const
export type PaidTier = (typeof paidTiers)[number]
export type Tier = (typeof tiers)[number]
export type Product = 'quotidiano' | 'giornalista'
export type Role = 'admin' | 'checker' | 'guest' | 'banned'
export type Topic = { id: string; name: string }
export type Identity = { name: string; email: string; country: string; phone: string; avatar: Art }
export type Writer = { id: string; name: string; avatar: Art; guest: boolean }
export type Viewer = Identity & {
  id: string
  roles: Role[]
  tier: Tier
  compact: boolean
  excerpts: boolean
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
export type Article = Story & { body: string[]; hasLead: boolean }
export type Overview = {
  viewer: Viewer
  stories: Story[]
  deleted: Story[]
  personas: { id: string; name: string; label: string }[]
  seed: number
  edition: string
}
export type Issues = Record<string, string>
export type Outcome =
  { ok: true; id?: number; key?: string } | { ok: false; errors: Issues; limited?: boolean }

export function access(user: Viewer) {
  const readOnly = user.roles.includes('banned')
  const guest = user.roles.includes('guest')
  const admin = !readOnly && !guest && user.roles.includes('admin')
  const checker = !readOnly && !guest && user.roles.includes('checker')
  const originals = admin || user.tier === 'plus' || user.tier === 'pro'
  return { readOnly, guest, admin, checker, originals, tools: !readOnly && user.tier === 'pro' }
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

export function writersFor(stories: Story[]) {
  return [
    ...new Map(stories.filter((a) => !a.deleted).map((a) => [a.writer.id, a.writer])).values()
  ].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
}
export function groupWriters(writers: Writer[], first: string, last: string) {
  const groups = new Map<string, Writer[]>()
  const clean = (s: string) => s.trim().toLowerCase()
  for (const writer of writers) {
    const [given, ...rest] = clean(writer.name).split(/\s+/)
    if (!given.startsWith(clean(first)) || !rest.join(' ').startsWith(clean(last))) continue
    const letter = given[0].toUpperCase()
    if (!groups.has(letter)) groups.set(letter, [])
    groups.get(letter)!.push(writer)
  }
  return [...groups]
}
export const plans = {
  plus: { name: 'Plus', price: '$1.99' },
  pro: { name: 'Pro', price: '$4.99' }
} as const satisfies Record<PaidTier, { name: string; price: string }>
export const products = ['quotidiano', 'giornalista'] as const
export const roster = ['Elena Fischer', 'Foews Fact-Check Team']
export const contact = 'contact@foews.com'
export const limit = 10 * 1024 * 1024
export const noPermission = 'This account can only read stories.'
export const roleNames: Record<Role, string> = {
  admin: 'Administrator',
  checker: 'Fact-checker',
  guest: 'Guest',
  banned: 'Banned'
}
