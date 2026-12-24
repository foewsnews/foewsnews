import { z } from 'zod'
import { artwork } from './art'
import { codes } from './codes'
import { products, roleOptions, roster, type Issues } from './domain'
import { topics } from './catalog'

export const passwordRules = [
  { label: '12 or more characters', test: (s: string) => s.length >= 12 },
  { label: 'Uppercase and lowercase letters', test: (s: string) => /[A-Z]/.test(s) && /[a-z]/.test(s) },
  { label: 'One number', test: (s: string) => /\d/.test(s) },
  { label: 'One symbol', test: (s: string) => /[^A-Za-z0-9\s]/.test(s) }
]
const plain = z.string().regex(/^[\x20-\x7e]*$/, 'Use English letters, numbers and punctuation.')
const name = plain.trim().min(1, 'Add a name.').max(72, 'Keep it under 73 characters.')
export const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, 'This email is too long.')
  .pipe(z.email('Check the email address.'))
export const identitySchema = z
  .object({
    name,
    email,
    country: z.string().trim().max(4, 'Check the country code.'),
    phone: z.string().trim().max(24, 'Check the phone number and its length.'),
    avatar: z.enum(artwork)
  })
  .superRefine(({ country, phone }, ctx) => {
    if (!country && !phone) return
    if (!/^\+\d{1,3}$/.test(country) || !codes.has(country.slice(1)))
      ctx.addIssue({
        code: 'custom',
        path: ['country'],
        message: 'Check the country code, including +.'
      })
    const digits = phone.replace(/\D/g, '')
    if (
      !/^[\d ()-]+$/.test(phone) ||
      digits.length < 6 ||
      country.length - 1 + digits.length > 15 ||
      phone.length > 24 ||
      /^0+$/.test(digits)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['phone'],
        message: 'Check the phone number and its length.'
      })
  })

export function normalizeLink(raw: string) {
  try {
    const u = new URL(raw.trim())
    if (
      !['https:', 'http:'].includes(u.protocol) ||
      u.username ||
      u.password ||
      !u.hostname.includes('.') ||
      /\s/.test(raw.trim()) ||
      !/^https?:\/\//i.test(raw.trim())
    )
      return ''
    for (const k of Array.from(u.searchParams.keys()))
      if (/^(utm_|fbclid$|gclid$)/i.test(k)) u.searchParams.delete(k)
    u.searchParams.sort()
    return u.host.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '').toLowerCase() + u.search
  } catch {
    return ''
  }
}

export const repeatedLink = 'This link is repeated. Choose a different one.'

export function linkErrors(rows: string[], required: boolean) {
  const normalized = rows.map(normalizeLink)
  return rows.map((row, i) => {
    if (!row.trim()) return required ? 'Add a source.' : ''
    if (row.length > 2048 || !normalized[i]) return 'Use a full link starting with https:// or http://.'
    if (normalized.some((v, j) => j !== i && normalized[i] === v)) return repeatedLink
    return ''
  })
}

function links(required: boolean) {
  return z
    .array(z.string().trim())
    .length(3, 'Use three link slots.')
    .superRefine((rows, ctx) => {
      linkErrors(rows, required).forEach((message, index) => {
        if (message) ctx.addIssue({ code: 'custom', message, path: [index] })
      })
    })
}

const storyId = z.number().int().positive()
const publish = z
  .object({
    kind: z.literal('publish'),
    title: z.string().trim().min(1, 'Add a title.').max(180, 'Use up to 180 characters.'),
    excerpt: z.string().trim().min(1, 'Add a short summary.').max(480, 'Use up to 480 characters.'),
    body: z
      .string()
      .trim()
      .min(1, 'Write your story first.')
      .max(100000, 'Use up to 100,000 characters.'),
    region: z.string(),
    topic: z.string(),
    original: z.boolean(),
    author: z.string(),
    verifier: z.string(),
    resources: links(false),
    sources: z.array(z.string().trim()).max(3)
  })
  .superRefine((v, ctx) => {
    const issue = (field: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [field], message })
    if (!v.original) {
      if (!Object.hasOwn(topics, v.region)) issue('region', 'Choose a region.')
      else if (!topics[v.region].some((t) => t.id === v.topic))
        issue('topic', 'Choose a topic from this region.')
      return
    }
    const result = name.safeParse(v.author)
    if (!result.success) issue('author', result.error.issues[0].message)
    if (!roster.includes(v.verifier) || v.verifier.toLowerCase() === v.author.trim().toLowerCase())
      issue('verifier', 'Choose a different fact-checker from the list.')
    const check = links(true).safeParse(v.sources)
    if (!check.success)
      for (const e of check.error.issues)
        ctx.addIssue({ code: 'custom', path: ['sources', ...e.path], message: e.message })
  })

export const newPassword = plain
  .max(256, 'Use up to 256 characters.')
  .refine((s) => passwordRules.every((r) => r.test(s)), 'Meet all the requirements below.')
const currentPassword = z
  .string()
  .min(1, 'Enter your current password.')
  .max(256, 'Use up to 256 characters.')
const token = z.uuid()
const accountId = z.string().min(1).max(128)
export const authStep = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('code'),
    token,
    channel: z.enum(['email', 'phone']),
    destination: z.string(),
    demoSuffix: z.string().optional(),
    resendAt: z.number(),
    expiresAt: z.number()
  }),
  z.object({ kind: z.literal('reset'), token }),
  z.object({ kind: z.literal('help') })
])
const identityOptions = [
  z.object({ kind: z.literal('profile'), accountId, profile: identitySchema }),
  z.object({ kind: z.literal('register'), profile: identitySchema, password: newPassword }),
  z.object({ kind: z.literal('login'), email, password: currentPassword }),
  z.object({ kind: z.literal('recover'), email }),
  z.object({
    kind: z.literal('verify-code'),
    token,
    code: z.string().regex(/^[0-9]{6}$/, 'Enter all six digits.')
  }),
  z.object({ kind: z.literal('resend-code'), token }),
  z.object({ kind: z.literal('cancel-flow'), token }),
  z.object({ kind: z.literal('reset-password'), token, password: newPassword }),
  z.object({ kind: z.literal('logout'), accountId }),
  z.object({ kind: z.literal('remove-account'), accountId, confirm: z.literal(true) }),
  z.object({ kind: z.literal('switch'), id: accountId.nullable() }),
  z.object({
    kind: z.literal('password'),
    accountId,
    current: currentPassword,
    next: newPassword
  })
] as const
const identityKinds = new Set<string>(identityOptions.map((option) => option.shape.kind.value))
export type IdentityCommand = z.infer<(typeof identityOptions)[number]>
export function isIdentityCommand(command: Command): command is IdentityCommand {
  return identityKinds.has(command.kind)
}

export const commandSchema = z.discriminatedUnion('kind', [
  ...identityOptions,
  publish,
  z.object({ kind: z.literal('verify'), id: storyId, sources: links(true) }),
  z.object({
    kind: z.literal('report'),
    id: storyId,
    text: z.string().trim().min(1, 'Tell us what happened.').max(4000, 'Use up to 4,000 characters.')
  }),
  z.object({ kind: z.literal('react'), id: storyId, liked: z.boolean() }),
  z.object({ kind: z.literal('delete'), id: storyId }),
  z.object({ kind: z.literal('restore'), id: storyId }),
  z.object({ kind: z.literal('avatar'), avatar: z.enum(artwork) }),
  z.object({ kind: z.literal('settings'), compact: z.boolean(), excerpts: z.boolean() }),
  z.object({
    kind: z.literal('roles'),
    id: z.string().min(1).max(128),
    roles: z
      .array(z.enum(roleOptions))
      .max(roleOptions.length)
      .refine((roles) => new Set(roles).size === roles.length, 'Choose each role only once.')
  }),
  z.object({
    kind: z.literal('membership'),
    tier: z.enum(['free', 'originals', 'pro']),
    payment: z.literal('test-card').optional()
  }),
  z.object({
    kind: z.literal('key'),
    product: z.enum(products),
    operation: z.enum(['revoke', 'rotate', 'reveal'])
  })
])

export type Command = z.infer<typeof commandSchema>
export function issues(error: z.ZodError) {
  const result: Issues = {}
  for (const e of error.issues) result[e.path.join('.') || 'form'] ??= e.message
  return result
}
export function validCard(value: string) {
  const numbers = value.replace(/[\s-]/g, '')
  if (!/^\d{13,19}$/.test(numbers) || /^(\d)\1+$/.test(numbers)) return false
  return (
    [...numbers].reverse().reduce((sum, n, i) => {
      const x = Number(n) * (i % 2 === 0 ? 1 : 2)
      return sum + (x > 9 ? x - 9 : x)
    }, 0) %
      10 ===
    0
  )
}
export function validExpiry(value: string, now = new Date()) {
  const parts = /^(0[1-9]|1[0-2])\/(\d\d)$/.exec(value)
  return !!parts && Date.UTC(2000 + Number(parts[2]), Number(parts[1]), 1) > now.getTime()
}
export function formatExpiry(value: string, deleting: boolean) {
  if (!/^\d{0,2}\/?\d{0,2}$/.test(value) || deleting) return value
  const digits = value.replace('/', '')
  return digits.length >= 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits
}
export const billingSchema = z.object({
  name,
  email,
  card: z
    .string()
    .refine(validCard, 'Check the card number.')
    .refine(
      (s) => s.replace(/[\s-]/g, '') === '4242424242424242',
      'Use the example card ending in 4242.'
    ),
  expiry: z.string().refine((value) => validExpiry(value), 'Use a current or future date in MM/YY.'),
  cvc: z.string().regex(/^\d{3,4}$/, 'Enter 3 or 4 digits.')
})
