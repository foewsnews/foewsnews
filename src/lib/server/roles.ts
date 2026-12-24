import { roleNames, visibleRoles, type Role } from '../domain'

const adminEmails = ['admin@foews.example', 'maya.chen@example.com']
const factCheckerEmails = [
  'factcheck@foews.example',
  'elena.fischer@example.com',
  'admin@foews.example'
]
const blacklistedEmails = ['banned@foews.example', 'restricted@foews.example']
const guestEmails = ['guest@foews.example', 'jordan.blake@example.com', 'priya.nair@example.com']

export function rolesFor(email: string): Role[] {
  const key = email.toLowerCase().trim()
  const roles: Role[] = []
  if (adminEmails.includes(key)) roles.push('admin')
  if (factCheckerEmails.includes(key)) roles.push('checker')
  if (guestEmails.includes(key)) roles.push('guest')
  if (blacklistedEmails.includes(key)) roles.push('banned')
  return roles
}

export function roleLabel(roles: Role[]) {
  return (
    visibleRoles(roles)
      .map((role) => roleNames[role])
      .join(' + ') || 'Reader'
  )
}

type ManagedAccount = { roles: Role[] }

function activeAdmin(roles: Role[]) {
  return roles.includes('admin') && !roles.includes('banned')
}

export function roleChangeIssue(
  accounts: Record<string, ManagedAccount>,
  actorId: string,
  targetId: string,
  nextRoles: Role[]
): string | null {
  const actor = accounts[actorId]
  if (!actor || !activeAdmin(actor.roles)) return 'Only an administrator can manage community roles.'
  if (!Object.hasOwn(accounts, targetId)) return 'Choose an account from the list.'
  const target = accounts[targetId]
  if (targetId === actorId) {
    if (!nextRoles.includes('admin')) return 'You can’t remove your own administrator role.'
    if (nextRoles.includes('banned')) return 'You can’t ban your own administrator account.'
  }
  if (
    activeAdmin(target.roles) &&
    !activeAdmin(nextRoles) &&
    !Object.entries(accounts).some(([id, account]) => id !== targetId && activeAdmin(account.roles))
  )
    return 'Foews must always have at least one active administrator.'
  return null
}
