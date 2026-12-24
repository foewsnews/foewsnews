import type { Factor } from '../../domain'

export type Destination = { channel: Factor; address: string }

export interface PasswordVerifier {
  verify(accountId: string, password: string): Promise<boolean>
}

export interface VerificationProvider {
  issue(address: string): Promise<string>
  verify(reference: string, code: string): Promise<boolean>
}

export type IdentityServices = {
  passwords: PasswordVerifier
  email: VerificationProvider
  phone: VerificationProvider
}
