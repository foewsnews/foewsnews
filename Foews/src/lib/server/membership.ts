import type { Product, Tier } from '../domain'

export type SuspendedMembership = {
  tier: Tier
  keys: Partial<Record<Product, string>>
}

export type MembershipState = {
  tier: Tier
  keys: Partial<Record<Product, string>>
  suspendedMembership?: SuspendedMembership
}

export function suspendMembership(account: MembershipState): boolean {
  const keys = account.keys ?? {}
  const hasActiveEntitlement = account.tier !== 'free' || Object.keys(keys).length > 0
  let changed = false

  if (hasActiveEntitlement && !account.suspendedMembership) {
    account.suspendedMembership = { tier: account.tier, keys: { ...keys } }
    changed = true
  }
  if (hasActiveEntitlement) {
    account.tier = 'free'
    account.keys = {}
    changed = true
  }

  return changed
}

export function restoreMembership(account: MembershipState): boolean {
  const suspended = account.suspendedMembership
  if (!suspended) return false

  account.tier = suspended.tier
  account.keys = { ...suspended.keys }
  delete account.suspendedMembership
  return true
}
