import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

export interface Passwords {
  readonly demoSuffix?: string
  hash(password: string): Promise<string>
  verify(password: string, stored: string | null): Promise<boolean>
}

const cost = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

function derive(password: string, salt: string, legacy = false) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, legacy ? {} : cost, (error, key) =>
      error ? reject(error) : resolve(key)
    )
  })
}

export const hashedPasswords: Passwords = {
  async hash(password) {
    const salt = randomBytes(16).toString('hex')
    const key = await derive(password, salt)
    return ['scrypt-v1', salt, key.toString('hex')].join('.')
  },
  async verify(password, stored) {
    if (!stored) return false
    const parts = stored.split('.')
    const legacy = parts.length === 2
    if (!legacy && (parts.length !== 3 || parts[0] !== 'scrypt-v1')) return false
    const [salt, hash] = parts.slice(-2)
    if (!/^[a-f0-9]{32}$/.test(salt) || !/^[a-f0-9]{128}$/.test(hash)) return false
    const key = await derive(password, salt, legacy)
    return timingSafeEqual(key, Buffer.from(hash, 'hex'))
  }
}
