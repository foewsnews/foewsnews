import type { Identity } from '../../domain'
import type { Destination } from './providers'

export type Intent =
  | { kind: 'register'; profile: Identity; hash: string }
  | { kind: 'profile'; accountId: string; profile: Identity }
  | { kind: 'login' | 'recover'; accountId: string }

type Ticket = {
  token: string
  owner: string | null
  expiresAt: number
}

export type Pending = Ticket &
  (
    | {
        kind: 'code'
        intent: Intent
        current: Destination
        remaining: Destination[]
        reference: string
        resendAt: number
        resends: number
        attempts: number
      }
    | { kind: 'reset'; accountId: string }
  )
