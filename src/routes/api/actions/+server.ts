import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { commandSchema, issues } from '$lib/validate'
import { attachmentLimitMessage, limit, type Outcome } from '$lib/domain'

const reply = (result: Outcome, status: number) =>
  json(result, { status, headers: { 'Cache-Control': 'no-store' } })
export const POST: RequestHandler = async ({ request, locals, url }) => {
  if (request.headers.get('origin') !== url.origin)
    return reply({ ok: false, errors: { form: 'Open Foews in a new tab and try again.' } }, 403)
  if (Number(request.headers.get('content-length')) > limit + 2 * 1024 * 1024)
    return reply({ ok: false, errors: { files: attachmentLimitMessage } }, 413)
  let data: FormData
  let payload: unknown
  try {
    data = await request.formData()
    payload = JSON.parse(String(data.get('command')))
  } catch {
    return reply({ ok: false, errors: { form: 'We couldn’t read this request. Try again.' } }, 400)
  }
  const valid = commandSchema.safeParse(payload)
  if (!valid.success) return reply({ ok: false, errors: issues(valid.error) }, 422)
  const files = (key: string) => data.getAll(key).filter((file): file is File => file instanceof File)
  const result = await locals.newsroom.execute(valid.data, files('file'), files('proof'))
  return reply(result, result.ok ? 200 : result.limited ? 429 : 422)
}
