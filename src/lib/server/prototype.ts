import { randomBytes, randomUUID } from 'node:crypto'
import {
  access,
  actionsFor,
  limit,
  products,
  roleNames,
  noPermission,
  type Article,
  type Outcome,
  type Viewer,
  type Story,
  type Product,
  type Evidence
} from '../domain'
import { artwork, cycle } from '../art'
import { topics } from '../catalog'
import { commandSchema, issues, type Command } from '../validate'
import { Workspace, passwordMatches, encodePassword, type State, type Entry } from './repository'
import { roleChangeIssue } from './roles'
import { restoreMembership, suspendMembership } from './membership'
import type { Newsroom } from './port'

function viewerFor(state: State): Viewer {
  const a = state.accounts[state.active]
  return {
    id: a.id,
    name: a.name,
    avatar: a.avatar,
    phone: a.phone,
    country: a.country,
    email: a.email,
    tier: a.tier,
    roles: [...a.roles],
    compact: a.compact,
    excerpts: a.excerpts,
    keys: { quotidiano: !!a.keys.quotidiano, giornalista: !!a.keys.giornalista }
  }
}
function present(state: State, entry: Entry): Story {
  const { by, body: _body, created, ...rest } = entry
  const liked = state.accounts[state.active].liked.includes(entry.id)
  const published = created ? age(Date.now() - created) : rest.published
  const writer = state.authors[by]
  const visibleWriter = access(viewerFor(state)).admin ? writer : { ...writer, guest: false }
  return { ...rest, writer: visibleWriter, liked, published }
}
function age(ms: number) {
  const min = Math.floor(ms / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return min + ' min ago'
  if (min < 1440) return Math.floor(min / 60) + ' h ago'
  return Math.floor(min / 1440) + ' d ago'
}
function open(state: State, id: number): Article | null {
  const entry = state.posts.find((post) => post.id === id && !post.deleted)
  if (!entry || (entry.region === 'originals' && !access(viewerFor(state)).originals)) return null
  return { ...present(state, entry), body: entry.body }
}
function fail(message: string, field = 'form'): Outcome {
  return { ok: false, errors: { [field]: message } }
}
function generate(product: Product) {
  return product + '_' + randomBytes(32).toString('base64url')
}
function evidence(verifier: string, links: string[]): Evidence {
  return { date: new Date().toISOString(), verifier, links, files: [] }
}
const bytes = (files: { size: number }[]) => files.reduce((n, f) => n + f.size, 0)
const maxFiles = 'Keep all attachments for this post within 10 MB.'
const reportWindow = 15 * 60 * 1000
const maxReports = 3

async function apply(
  db: Workspace,
  s: State,
  c: Command,
  uploads: File[],
  proof: File[]
): Promise<Outcome> {
  const user = viewerFor(s)
  const account = s.accounts[user.id]
  const caps = access(user)
  const ok = { ok: true } as const
  if (c.kind === 'switch') {
    if (!Object.hasOwn(s.accounts, c.id)) return fail('Choose an account from the list.')
    s.active = c.id
    return ok
  }
  if (c.kind === 'roles') {
    const issue = roleChangeIssue(s.accounts, user.id, c.id, c.roles)
    if (issue) return fail(issue)
    const target = s.accounts[c.id]
    const wasBanned = target.roles.includes('banned')
    const willBeBanned = c.roles.includes('banned')

    if (!wasBanned && willBeBanned) suspendMembership(target)
    else if (wasBanned && !willBeBanned) restoreMembership(target)

    target.roles = [...c.roles]
    target.label = c.roles.map((role) => roleNames[role]).join(' + ') || 'Reader'
    const author = s.authors[target.id]
    if (author) author.guest = target.roles.includes('guest') && !target.roles.includes('banned')
    return ok
  }
  if (caps.readOnly && c.kind !== 'settings') return fail(noPermission)
  const acceptsProof = c.kind === 'verify' || (c.kind === 'publish' && c.original)
  if ((uploads.length && c.kind !== 'publish') || (proof.length && !acceptsProof))
    return fail('Unexpected attachments.')
  if (new Set(proof.map((file) => file.name.toLowerCase() + '|' + file.size)).size !== proof.length)
    return fail('Choose different files for your fact-check.', 'files')
  if (bytes(uploads) + bytes(proof) > limit) return fail(maxFiles, 'files')
  switch (c.kind) {
    case 'avatar':
      account.avatar = c.avatar
      s.authors[user.id].avatar = c.avatar
      return ok
    case 'profile': {
      const { name, avatar, email } = c.profile
      if (
        Object.values(s.authors).some(
          (a) => a.id !== user.id && a.name.toLowerCase() === name.toLowerCase()
        )
      )
        return fail('This byline is already in use.', 'profile.name')
      if (
        Object.values(s.accounts).some(
          (a) => a.id !== user.id && (a.email === email || a.login === email)
        )
      )
        return fail('That address belongs to a different account.', 'profile.email')
      Object.assign(account, c.profile)
      Object.assign(s.authors[user.id], { name, avatar })
      return ok
    }
    case 'password':
      if (!(await passwordMatches(c.current, account.hash)))
        return fail('That password didn’t match.', 'current')
      if (c.current === c.next) return fail('Choose a different password.', 'next')
      account.hash = await encodePassword(c.next)
      return ok
    case 'settings':
      account.compact = c.compact
      account.excerpts = c.excerpts
      return ok
    case 'membership':
      if (c.tier === account.tier) return ok
      if (caps.guest && c.tier === 'originals')
        return fail('Guest access already includes Originals. Pro is available as an upgrade.')
      if (c.tier !== 'free' && c.payment !== 'test-card') return fail('Complete checkout to continue.')
      account.tier = c.tier
      account.keys = {}
      if (c.tier === 'pro') for (const product of products) account.keys[product] = generate(product)
      return ok
    case 'key':
      if (!caps.tools) return fail('Pro membership is required.')
      if (c.operation === 'revoke') {
        delete account.keys[c.product]
        return ok
      }
      if (c.operation === 'rotate') account.keys[c.product] = generate(c.product)
      if (!account.keys[c.product]) return fail('Generate a key first.')
      return { ok: true, key: account.keys[c.product] }
    case 'publish': {
      if (c.original && !caps.admin) return fail('Only the editorial team can publish Originals.')
      const id = Math.max(0, ...s.posts.map((p) => p.id)) + 1
      let by = user.id
      let verification: Evidence | null = null
      if (c.original) {
        const name = c.author.trim()
        const known = Object.values(s.authors).find((w) => w.name.toLowerCase() === name.toLowerCase())
        if (known && s.accounts[known.id] && access(viewerFor({ ...s, active: known.id })).readOnly)
          return fail('Choose an active writer.', 'author')
        by = known?.id ?? randomUUID()
        if (!known) s.authors[by] = { id: by, name, guest: false, avatar: cycle(artwork, id) }
        verification = evidence(c.verifier, c.sources)
        verification.files = await db.attach(proof)
      }
      const topic = c.original
        ? { id: 'originals', name: 'Foews Originals' }
        : topics[c.region].find((t) => t.id === c.topic)!
      s.posts.unshift({
        id,
        by,
        verification,
        title: c.title,
        excerpt: c.excerpt,
        body: c.body.split(/\n\s*\n/),
        resources: c.resources.filter(Boolean),
        files: await db.attach(uploads),
        region: c.original ? 'originals' : c.region,
        topic: topic.id,
        topicLabel: topic.name,
        team: c.original ? 'Foews Editorial' : 'Community Post',
        created: Date.now(),
        published: 'Just now',
        readTime: Math.ceil(c.body.split(/\s+/).length / 220) + ' min read',
        likes: 0,
        deleted: false,
        cover: cycle(artwork, s.seed + id)
      })
      return { ok: true, id }
    }
  }
  const entry = s.posts.find((p) => p.id === c.id)
  if (!entry) return fail('This post is unavailable.')
  const permissions = actionsFor(user, present(s, entry))
  switch (c.kind) {
    case 'report': {
      if (!permissions.report) return fail('You can’t report this post.')
      const now = Date.now()
      account.reports = account.reports.filter((t) => now - t < reportWindow)
      if (account.reports.length >= maxReports)
        return {
          ok: false,
          limited: true,
          errors: {
            text: 'Thanks for looking out for the community. Please save reports for serious issues and try again in 15 minutes. For detailed feedback, email us.'
          }
        }
      account.reports.push(now)
      s.reports.push({ story: c.id, text: c.text })
      return ok
    }
    case 'verify':
      if (!permissions.verify) return fail('This post can’t be checked by this account.')
      if (bytes(entry.files) + bytes(proof) > limit) return fail(maxFiles, 'files')
      entry.verification = evidence(user.name, c.sources)
      entry.verification.files = await db.attach(proof)
      return ok
    case 'react':
      if (!permissions.like) return fail('Reactions aren’t available for this post.')
      if (account.liked.includes(entry.id) !== c.liked) {
        if (c.liked) account.liked.push(entry.id)
        else account.liked = account.liked.filter((n) => n !== entry.id)
        entry.likes += c.liked ? 1 : -1
      }
      return ok
    case 'restore':
    case 'delete':
      if (!permissions[c.kind]) return fail('You can’t change this post.')
      entry.deleted = c.kind === 'delete'
      return ok
  }
}

export function localNewsroom(db: Workspace): Newsroom {
  return {
    overview: (includeDirectory = false) =>
      db.transaction(async (s) => {
        const viewer = viewerFor(s)
        const caps = access(viewer)
        const all = s.posts.map((entry) => present(s, entry))
        const stories = all
          .filter((p) => !p.deleted)
          .map((p) =>
            p.region !== 'originals' || access(viewer).originals
              ? p
              : { ...p, verification: null, resources: [], files: [] }
          )
        const deleted = all.filter((p) => actionsFor(viewer, p).restore)
        const personas = Object.values(s.accounts).map(({ id, name, roles }) => ({
          id,
          name,
          roles: caps.admin || id === viewer.id ? [...roles] : null
        }))
        const managedAccounts = caps.admin && includeDirectory
          ? Object.values(s.accounts)
              .map(({ id, name, avatar, roles }) => ({
                id,
                name,
                avatar,
                roles: [...roles]
              }))
              .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
          : undefined
        return {
          result: {
            viewer,
            stories,
            deleted,
            personas,
            managedAccounts,
            seed: s.seed,
            edition: new Date().toISOString().slice(0, 10)
          }
        }
      }),
    read: (id) => db.transaction(async (s) => ({ result: open(s, id) })),
    file: (storyId, id) =>
      db.transaction(async (s) => {
        const post = open(s, storyId)
        const item =
          post && [...post.files, ...(post.verification?.files ?? [])].find((f) => f.id === id)
        return { result: item ? await db.bytes(item) : null }
      }),
    execute: async (raw, files = [], proof = []) => {
      const valid = commandSchema.safeParse(raw)
      if (!valid.success) return { ok: false, errors: issues(valid.error) }
      return db.transaction(async (s) => {
        const result = await apply(db, s, valid.data, files, proof)
        return {
          result,
          save: result.ok && !(valid.data.kind === 'key' && valid.data.operation === 'reveal')
        }
      })
    }
  }
}
