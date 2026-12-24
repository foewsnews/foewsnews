import { randomBytes, randomUUID } from 'node:crypto'
import {
  access,
  actionsFor,
  attachmentLimitMessage,
  limit,
  products,
  noPermission,
  type Article,
  type Outcome,
  type Story,
  type Product,
  type Evidence
} from '../domain'
import { artwork, cycle } from '../art'
import { topics } from '../catalog'
import { commandSchema, issues, isIdentityCommand, type Command } from '../validate'
import { current, fail, ok, viewerFor } from './auth/accounts'
import { identity } from './auth/identity'
import type { IdentityServices } from './auth/providers'
import { Workspace, type State, type Entry } from './repository'
import { roleChangeIssue, roleLabel } from './roles'
import { restoreMembership, suspendMembership } from './membership'
import type { Newsroom } from './port'

function present(state: State, entry: Entry, admin: boolean): Story {
  const { by, body: _body, created, ...rest } = entry
  const liked = current(state)?.liked.includes(entry.id) ?? false
  const published = created ? age(Date.now() - created) : rest.published
  const writer = state.authors[by]
  const visibleWriter = admin ? writer : { ...writer, guest: false }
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
  const caps = access(viewerFor(state))
  if (!entry || (entry.region === 'originals' && !caps.originals)) return null
  return { ...present(state, entry, caps.admin), body: entry.body }
}
function generate(product: Product) {
  return product + '_' + randomBytes(32).toString('base64url')
}
function evidence(verifier: string, links: string[]): Evidence {
  return { date: new Date().toISOString(), verifier, links, files: [] }
}
const bytes = (files: { size: number }[]) => files.reduce((n, f) => n + f.size, 0)
const reportWindow = 15 * 60 * 1000
const maxReports = 3

async function apply(
  db: Workspace,
  s: State,
  c: Command,
  services: IdentityServices,
  uploads: File[],
  proof: File[]
): Promise<Outcome> {
  const acceptsProof = c.kind === 'verify' || (c.kind === 'publish' && c.original)
  if ((uploads.length && c.kind !== 'publish') || (proof.length && !acceptsProof))
    return fail('Unexpected attachments.')
  if (isIdentityCommand(c)) return identity(s, services, c)
  const account = current(s)
  if (c.kind === 'settings') {
    const preferences = account ?? s.preferences
    preferences.compact = c.compact
    preferences.excerpts = c.excerpts
    return ok
  }
  if (!account || access(account).readOnly) return fail(noPermission)
  const user = viewerFor(s)
  const caps = access(user)
  if (c.kind === 'roles') {
    const issue = roleChangeIssue(s.accounts, account.id, c.id, c.roles)
    if (issue) return fail(issue)
    const target = s.accounts[c.id]
    const wasBanned = target.roles.includes('banned')
    const willBeBanned = c.roles.includes('banned')

    if (!wasBanned && willBeBanned) suspendMembership(target)
    else if (wasBanned && !willBeBanned) restoreMembership(target)

    target.roles = [...c.roles]
    target.label = roleLabel(target.roles)
    const author = s.authors[target.id]
    if (author) author.guest = access(target).guest
    return ok
  }
  if (new Set(proof.map((file) => file.name.toLowerCase() + '|' + file.size)).size !== proof.length)
    return fail('Choose different files for your fact-check.', 'files')
  if (bytes(uploads) + bytes(proof) > limit) return fail(attachmentLimitMessage, 'files')
  switch (c.kind) {
    case 'avatar':
      account.avatar = c.avatar
      s.authors[account.id].avatar = c.avatar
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
      const id = s.nextStoryId
      let by = account.id
      let verification: Evidence | null = null
      if (c.original) {
        const name = c.author.trim()
        const known = Object.values(s.authors).find((w) => w.name.toLowerCase() === name.toLowerCase())
        if (known && s.accounts[known.id] && access(s.accounts[known.id]).readOnly)
          return fail('Choose an active writer.', 'author')
        by = known?.id ?? randomUUID()
        if (!known) s.authors[by] = { id: by, name, guest: false, avatar: cycle(artwork, id) }
        verification = evidence(c.verifier, c.sources)
        verification.files = await db.attach(proof)
      }
      const topic = c.original
        ? { id: 'originals', name: 'Foews Originals' }
        : topics[c.region].find((t) => t.id === c.topic)!
      s.nextStoryId++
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
  const permissions = actionsFor(user, present(s, entry, caps.admin))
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
            text: 'You’ve sent three reports. Try again in 15 minutes or email us at'
          }
        }
      account.reports.push(now)
      s.reports.push({ story: c.id, text: c.text })
      return ok
    }
    case 'verify':
      if (!permissions.verify) return fail('This post can’t be checked by this account.')
      if (bytes(entry.files) + bytes(proof) > limit) return fail(attachmentLimitMessage, 'files')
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

export function localNewsroom(db: Workspace, services: IdentityServices): Newsroom {
  return {
    overview: ({ includeDirectory, includePersonas } = {}) =>
      db.transaction(async (s) => {
        const viewer = viewerFor(s)
        const caps = access(viewer)
        const all = s.posts.map((entry) => present(s, entry, caps.admin))
        const stories = all
          .filter((p) => !p.deleted && (!caps.readOnly || p.region !== 'originals'))
          .map((p) =>
            p.region !== 'originals' || caps.originals
              ? p
              : { ...p, verification: null, resources: [], files: [] }
          )
        const deleted = all.filter((p) => actionsFor(viewer, p).restore)
        const personas = includePersonas
          ? Object.values(s.accounts)
              .filter((a) => a.demo)
              .map(({ id, name, roles }) => ({
                id,
                name,
                roles: caps.admin || id === viewer.id ? [...roles] : null
              }))
          : undefined
        const managedAccounts =
          caps.admin && includeDirectory
            ? Object.values(s.accounts).map(({ id, name, avatar, roles }) => ({
                id,
                name,
                avatar,
                roles: [...roles]
              }))
            : undefined
        return {
          result: {
            viewer,
            demo: { passwordSuffix: services.passwords.demoSuffix },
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
      const command = valid.data
      return db.transaction(async (s) => {
        const removed =
          command.kind === 'remove-account' ? s.posts.filter((p) => p.by === s.active) : []
        const result = await apply(db, s, command, services, files, proof)
        const discarded =
          result.ok && removed.length
            ? removed.flatMap((p) => [...p.files, ...(p.verification?.files ?? [])])
            : undefined
        return {
          result,
          discarded,
          save:
            !(command.kind === 'key' && command.operation === 'reveal') &&
            (result.ok || isIdentityCommand(command))
        }
      })
    }
  }
}
