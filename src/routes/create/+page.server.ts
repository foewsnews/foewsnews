import { requireActiveAccount } from '$lib/server/requireActiveAccount'
import type { PageServerLoad } from './$types'

export const load: PageServerLoad = requireActiveAccount
