import { invalidate } from '$app/navigation'
import { authStep, type Command } from './validate'
import type { Outcome } from './domain'

function isOutcome(value: unknown, command: Command): value is Outcome {
  if (!value || typeof value !== 'object' || !('ok' in value)) return false
  if (value.ok === false) {
    if (!('errors' in value) || !value.errors || typeof value.errors !== 'object') return false
    const messages = Object.values(value.errors)
    return messages.length > 0 && messages.every((item) => typeof item === 'string')
  }
  if (value.ok !== true) return false
  if ('step' in value) return authStep.safeParse(value.step).success
  if (command.kind === 'register' || command.kind === 'recover' || command.kind === 'resend-code')
    return false
  if (command.kind === 'publish')
    return (
      'id' in value && typeof value.id === 'number' && Number.isSafeInteger(value.id) && value.id > 0
    )
  if (command.kind === 'key' && command.operation === 'reveal')
    return 'key' in value && typeof value.key === 'string' && value.key.length > 0
  return true
}

export async function request(
  command: Command,
  uploads: File[] = [],
  evidence: File[] = []
): Promise<Outcome> {
  const data = new FormData()
  data.set('command', JSON.stringify(command))
  for (const item of uploads) data.append('file', item)
  for (const item of evidence) data.append('proof', item)
  let result: Outcome
  try {
    const response = await fetch('/api/actions', { method: 'POST', body: data })
    if (response.status === 413)
      return { ok: false, errors: { files: 'That upload is too large. Try a smaller file.' } }
    const body: unknown = response.headers.get('content-type')?.includes('application/json')
      ? await response.json().catch(() => null)
      : null
    if (!isOutcome(body, command) || (!response.ok && body.ok))
      return { ok: false, errors: { form: 'We couldn’t complete that request. Please try again.' } }
    result = body
  } catch {
    return { ok: false, errors: { form: 'Couldn’t reach Foews. Check your connection and try again.' } }
  }
  return result
}

export async function refresh() {
  await invalidate('foews:overview')
}

export async function send(
  command: Command,
  uploads: File[] = [],
  evidence: File[] = []
): Promise<Outcome> {
  const result = await request(command, uploads, evidence)
  if (result.ok && !result.step && !(command.kind === 'key' && command.operation === 'reveal')) {
    try {
      await refresh()
    } catch {
      window.location.reload()
    }
  }
  return result
}

export async function download(href: string, name: string) {
  const response = await fetch(href)
  if (!response.ok) throw new Error('File unavailable')
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
