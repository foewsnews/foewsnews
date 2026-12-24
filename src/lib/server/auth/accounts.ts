import { randomUUID } from 'node:crypto'
import { access, type Factor, type Identity, type Outcome, type Viewer } from '../../domain'
import { createAccount, type Account, type State } from '../repository'
import type { Destination } from './providers'

export const ok = { ok: true } as const
export function fail(message: string, field = 'form'): Outcome {
  return { ok: false, errors: { [field]: message } }
}

export function current(state: State) {
  return state.active === null ? undefined : state.accounts[state.active]
}

export function viewerFor(state: State): Viewer {
  const account = current(state)
  if (!account)
    return {
      id: null,
      roles: [],
      name: 'Signed out',
      avatar: 'sakura',
      email: '',
      country: '',
      phone: '',
      tier: 'free',
      keys: { quotidiano: false, giornalista: false },
      ...state.preferences
    }
  const { id, name, avatar, email, country, phone, roles, tier, compact, excerpts, keys } = account
  return {
    id,
    name,
    avatar,
    email,
    country,
    phone,
    roles: [...roles],
    tier,
    compact,
    excerpts,
    keys: { quotidiano: !!keys.quotidiano, giornalista: !!keys.giornalista }
  }
}

export function activate(s: State, id: string | null) {
  delete s.pending
  s.active = id
  return ok
}

export function available(s: State, profile: Identity, id?: string) {
  if (
    Object.values(s.authors).some(
      (a) => a.id !== id && a.name.toLowerCase() === profile.name.toLowerCase()
    )
  )
    return fail('This byline is already in use.', 'profile.name')
  if (Object.values(s.accounts).some((a) => a.id !== id && a.email === profile.email))
    return fail('That address belongs to a different account.', 'profile.email')
}

function phone(p: Identity) {
  return p.country + p.phone.replace(/\D/g, '')
}

export function changedContacts(profile: Identity, account?: Account) {
  const contacts: Destination[] = []
  if (account?.email !== profile.email) contacts.push({ channel: 'email', address: profile.email })
  const previous = account ? phone(account) : ''
  const next = phone(profile)
  if (previous !== next) contacts.push({ channel: 'phone', address: next || previous })
  return contacts
}

export function factors(account: Account) {
  const contacts: Destination[] = []
  if (account.verified.includes('email')) contacts.push({ channel: 'email', address: account.email })
  if (account.verified.includes('phone') && account.phone)
    contacts.push({ channel: 'phone', address: phone(account) })
  return contacts
}

export function saveProfile(s: State, account: Account, profile: Identity) {
  const verified = new Set<Factor>(account.verified)
  for (const { channel } of changedContacts(profile, account)) verified.add(channel)
  if (!profile.phone) verified.delete('phone')
  account.verified = [...verified]
  Object.assign(account, profile)
  Object.assign(s.authors[account.id], { name: profile.name, avatar: profile.avatar })
  return ok
}

export function register(s: State, profile: Identity, hash: string) {
  const id = randomUUID()
  const account = createAccount(id, profile, [], hash, s.preferences)
  account.verified = profile.phone ? ['email', 'phone'] : ['email']
  s.accounts[id] = account
  s.authors[id] = { id, name: profile.name, avatar: profile.avatar, guest: false }
  return activate(s, id)
}

export function remove(s: State, account: Account) {
  const { id } = account
  const others = Object.values(s.accounts).filter((a) => a.id !== id)
  if (access(account).admin && !others.some((a) => access(a).admin))
    return fail('Choose another administrator in Writers before removing your account.')
  const removed = new Set(s.posts.filter((p) => p.by === id).map((p) => p.id))
  s.posts = s.posts.filter((p) => !removed.has(p.id))
  for (const post of s.posts) {
    if (account.liked.includes(post.id)) post.likes = Math.max(0, post.likes - 1)
  }
  s.reports = s.reports.filter((report) => !removed.has(report.story))
  for (const other of others) other.liked = other.liked.filter((n) => !removed.has(n))
  delete s.accounts[id]
  delete s.authors[id]
  return activate(s, null)
}
