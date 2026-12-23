import { invalidate } from '$app/navigation'
import type { Command } from './validate'
import type { Outcome } from './domain'

export async function send(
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
      return { ok: false, errors: { files: 'Keep attachments within 10 MB.' } }
    if (!response.headers.get('content-type')?.includes('application/json'))
      return {
        ok: false,
        errors: { form: 'Foews couldn’t process this request. Reload the page and try again.' }
      }
    result = await response.json()
  } catch {
    return { ok: false, errors: { form: 'Couldn’t reach Foews. Check your connection and try again.' } }
  }
  if (result.ok && !(command.kind === 'key' && command.operation === 'reveal')) {
    try {
      await invalidate('foews:overview')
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
