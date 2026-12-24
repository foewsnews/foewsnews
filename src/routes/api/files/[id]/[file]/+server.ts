import { error } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
export const GET: RequestHandler = async ({ locals, params }) => {
  const result = await locals.newsroom.file(Number(params.id), params.file)
  if (!result) error(404, 'File unavailable')
  return new Response(new Uint8Array(result.bytes), {
    headers: {
      'Content-Disposition':
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(result.name).replace(/['()*]/g, (s) => '%' + s.charCodeAt(0).toString(16)),
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store'
    }
  })
}
