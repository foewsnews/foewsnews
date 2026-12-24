import { access, noPermission, type Outcome } from '../../domain'
import type { IdentityCommand } from '../../validate'
import type { State } from '../repository'
import { activate, available, changedContacts, current, factors, fail, ok, remove } from './accounts'
import { begin, proceed } from './challenges'
import type { IdentityServices } from './providers'

function limited(s: State, now: number) {
  s.attempts = (s.attempts ?? []).filter((t) => t > now - 60_000)
  if (s.attempts.length >= 12) return true
  s.attempts.push(now)
  return false
}

export async function identity(
  s: State,
  services: IdentityServices,
  c: IdentityCommand,
  now = Date.now()
): Promise<Outcome> {
  const account = current(s)
  if (c.kind === 'switch') {
    if (c.id !== null && (!Object.hasOwn(s.accounts, c.id) || !s.accounts[c.id].demo))
      return fail('Choose a demo account from the list.')
    return activate(s, c.id)
  }
  if ('token' in c) return proceed(s, services, c, now)
  if ('accountId' in c) {
    if (!account || c.accountId !== account.id)
      return fail('Your account changed. Refresh and try again.')
    if (c.kind === 'logout') return activate(s, null)
    if (c.kind === 'remove-account') return remove(s, account)
    if (access(account).readOnly) return fail(noPermission)
  } else if (account) return fail('Sign out before starting a new session.')
  if (limited(s, now))
    return { ok: false, limited: true, errors: { form: 'Give it a minute before trying again.' } }
  switch (c.kind) {
    case 'password':
      if (!account || !(await services.passwords.verify(c.current, account.hash)))
        return fail('That password didn’t match.', 'current')
      if (c.current === c.next) return fail('Choose a different password.', 'next')
      account.hash = await services.passwords.hash(c.next)
      delete s.pending
      return ok
    case 'profile': {
      if (!account) return fail(noPermission)
      const issue = available(s, c.profile, account.id)
      if (issue) return issue
      return begin(s, services, c, changedContacts(c.profile, account), now)
    }
    case 'register': {
      const issue = available(s, c.profile)
      if (issue) return issue
      const hash = await services.passwords.hash(c.password)
      return begin(
        s,
        services,
        { kind: 'register', profile: c.profile, hash },
        changedContacts(c.profile),
        now
      )
    }
    case 'login':
    case 'recover': {
      const target = Object.values(s.accounts).find((a) => a.email === c.email)
      if (c.kind === 'login') {
        const accepted = await services.passwords.verify(c.password, target?.hash ?? null)
        if (!target || !accepted) return fail('Check your email and password and try again.')
      }
      const contacts = target ? factors(target) : []
      if (!target || (c.kind === 'recover' && !contacts.length))
        return { ok: true, step: { kind: 'help' } }
      return begin(s, services, { kind: c.kind, accountId: target.id }, contacts, now)
    }
  }
}
