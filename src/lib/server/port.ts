import type { Article, Overview, Outcome } from '../domain'
import type { Command } from '../validate'

export type OverviewOptions = {
  includeDirectory?: boolean
  includePersonas?: boolean
}

export interface Newsroom {
  overview(options?: OverviewOptions): Promise<Overview>
  read(id: number): Promise<Article | null>
  file(storyId: number, id: string): Promise<{ name: string; bytes: Uint8Array } | null>
  execute(command: Command, uploads: File[], evidence: File[]): Promise<Outcome>
}
