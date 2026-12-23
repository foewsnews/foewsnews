import type { Role } from '../domain'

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

type ManagedAccount = { roles: Role[] }

export function roleChangeIssue(
  accounts: Record<string, ManagedAccount>,
  actorId: string,
  targetId: string,
  nextRoles: Role[]
): string | null {
  const actor = accounts[actorId]
  if (!actor || !actor.roles.includes('admin') || actor.roles.includes('banned'))
    return 'Only an administrator can manage community roles.'
  const target = accounts[targetId]
  if (!target) return 'Choose an account from the list.'
  if (targetId === actorId) {
    if (target.roles.includes('admin') && !nextRoles.includes('admin'))
      return 'You can’t remove your own administrator role.'
    if (nextRoles.includes('banned')) return 'You can’t ban your own administrator account.'
  }
  const activeAdmins = Object.values(accounts).filter(
    (member) => member.roles.includes('admin') && !member.roles.includes('banned')
  ).length
  const currentIsActiveAdmin = target.roles.includes('admin') && !target.roles.includes('banned')
  const nextIsActiveAdmin = nextRoles.includes('admin') && !nextRoles.includes('banned')
  if (activeAdmins - Number(currentIsActiveAdmin) + Number(nextIsActiveAdmin) < 1)
    return 'Foews must always have at least one active administrator.'
  return null
}
