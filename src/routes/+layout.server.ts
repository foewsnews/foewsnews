import { randomInt } from 'node:crypto'
import type { LayoutServerLoad } from './$types'

export const load: LayoutServerLoad = async ({ locals, depends }) => {
  depends('foews:overview')
  return { ...(await locals.newsroom.overview()), feedSeed: randomInt(2 ** 32) }
}
