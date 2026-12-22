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
  if (blacklistedEmails.includes(key)) return ['banned']
  if (guestEmails.includes(key)) return ['guest']
  const roles: Role[] = []
  if (adminEmails.includes(key)) roles.push('admin')
  if (factCheckerEmails.includes(key)) roles.push('checker')
  return roles
}
