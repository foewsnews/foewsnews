import type { Factor } from '../../domain'
import type { Passwords } from './passwords'

export type Destination = { channel: Factor; address: string }
export interface VerificationProvider {
  readonly demoSuffix?: string
  issue(address: string): Promise<string>
  verify(reference: string, code: string): Promise<boolean>
}
export type IdentityServices = {
  passwords: Passwords
  email: VerificationProvider
  phone: VerificationProvider
}
