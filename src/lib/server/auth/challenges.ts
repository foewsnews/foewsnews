import { randomUUID } from 'node:crypto'
import { access, type Outcome } from '../../domain'
import type { Command } from '../../validate'
import type { State } from '../repository'
import type { Intent, Pending } from './state'
import type { Destination, IdentityServices } from './providers'
import { activate, available, current, fail, ok, register, saveProfile } from './accounts'

const lifetime = 5 * 60_000
const resendDelay = 10_000
const maxResends = 3
const maxAttempts = 5
const expired = 'That request has expired. Close this window and try again.'

function ended(message = expired): Outcome {
  return { ok: false, ended: true, errors: { form: message } }
}

function mask({ address, channel }: Destination) {
  if (channel === 'phone') return '••• ••• ' + address.slice(-4)
  const [user, domain] = address.split('@')
  return user[0] + '•••@' + domain
}

function complete(s: State, intent: Intent, now: number): Outcome {
  switch (intent.kind) {
    case 'register':
      return available(s, intent.profile) ?? register(s, intent.profile, intent.hash)
    case 'profile': {
      const account = current(s)
      if (!account || account.id !== intent.accountId || access(account).readOnly) return ended()
      return available(s, intent.profile, account.id) ?? saveProfile(s, account, intent.profile)
    }
    case 'login':
      return activate(s, intent.accountId)
    case 'recover': {
      const token = randomUUID()
      s.pending = {
        owner: s.active,
        token,
        expiresAt: now + lifetime,
        kind: 'reset',
        accountId: intent.accountId
      }
      return { ok: true, step: { kind: 'reset', token } }
    }
  }
}

export async function begin(
  s: State,
  services: IdentityServices,
  intent: Intent,
  contacts: Destination[],
  now: number,
  resends = 0,
  attempts = 0
): Promise<Outcome> {
  const [contact, ...remaining] = contacts
  if (!contact) {
    delete s.pending
    return complete(s, intent, now)
  }
  const reference = await services[contact.channel].issue(contact.address)
  const token = randomUUID()
  const expiresAt = now + lifetime
  const resendAt = now + resendDelay
  s.pending = {
    kind: 'code',
    owner: s.active,
    intent,
    token,
    expiresAt,
    reference,
    resends,
    attempts,
    current: contact,
    remaining,
    resendAt
  }
  return {
    ok: true,
    step: {
      kind: 'code',
      token,
      channel: contact.channel,
      destination: mask(contact),
      demoSuffix: services[contact.channel].demoSuffix,
      expiresAt,
      resendAt
    }
  }
}

type Continuation = Extract<Command, { token: string }>
function valid(step: Pending | undefined, token: string, s: State, now: number): step is Pending {
  return !!step && step.owner === s.active && step.token === token && step.expiresAt > now
}

export async function proceed(
  s: State,
  services: IdentityServices,
  command: Continuation,
  now: number
): Promise<Outcome> {
  const step = s.pending
  if (!valid(step, command.token, s, now)) return ended()
  if (command.kind === 'cancel-flow') {
    delete s.pending
    return ok
  }
  if (command.kind === 'reset-password') {
    if (step.kind !== 'reset') return ended()
    const account = s.accounts[step.accountId]
    account.hash = await services.passwords.hash(command.password)
    delete s.pending
    return ok
  }
  if (step.kind !== 'code') return ended()
  if (command.kind === 'resend-code') {
    if (step.resends >= maxResends)
      return fail('That was the last resend. Close this window and start again.')
    if (now < step.resendAt) return fail('Wait a few seconds before requesting a new code.')
    return begin(
      s,
      services,
      step.intent,
      [step.current, ...step.remaining],
      now,
      step.resends + 1,
      step.attempts
    )
  }
  if (!(await services[step.current.channel].verify(step.reference, command.code))) {
    step.attempts++
    if (step.attempts >= maxAttempts) {
      delete s.pending
      return ended('Too many tries. Close this window and start again.')
    }
    return fail('That code didn’t match. Give it another try.', 'code')
  }
  return begin(s, services, step.intent, step.remaining, now)
}
