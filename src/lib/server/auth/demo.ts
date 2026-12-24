import { randomUUID } from 'node:crypto'
import type { IdentityServices, VerificationProvider } from './providers'

function codes(suffix: string): VerificationProvider {
  return {
    async issue() {
      return randomUUID()
    },
    async verify(_, code) {
      return /^[0-9]{6}$/.test(code) && code.endsWith(suffix)
    }
  }
}

export const demoIdentity: IdentityServices = {
  passwords: {
    async verify(_, password) {
      return password.endsWith('$')
    }
  },
  email: codes('1'),
  phone: codes('0')
}
