import { randomUUID } from 'node:crypto'
import { hashedPasswords, type Passwords } from './passwords'
import type { IdentityServices, VerificationProvider } from './providers'

const passwordSuffix = '$'
const demoPasswords: Passwords = {
  demoSuffix: passwordSuffix,
  hash: hashedPasswords.hash,
  async verify(password, stored) {
    return password.endsWith(passwordSuffix) || hashedPasswords.verify(password, stored)
  }
}

function demoCodes(suffix: string): VerificationProvider {
  return {
    demoSuffix: suffix,
    async issue() {
      return randomUUID()
    },
    async verify(_, code) {
      return /^[0-9]{6}$/.test(code) && code.endsWith(suffix)
    }
  }
}

export const demoIdentity: IdentityServices = {
  passwords: demoPasswords,
  email: demoCodes('1'),
  phone: demoCodes('0')
}
