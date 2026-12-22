import type { Newsroom } from '$lib/server/port'
declare global {
  namespace App {
    interface PageState {
      first?: string
      last?: string
    }
    interface Locals {
      newsroom: Newsroom
    }
  }
}
export {}
