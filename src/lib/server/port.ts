import type { Article, Overview, Outcome } from '../domain'
import type { Command } from '../validate'

export interface Newsroom {
  overview(includeDirectory?: boolean): Promise<Overview>
  read(id: number): Promise<Article | null>
  file(storyId: number, id: string): Promise<{ name: string; bytes: Uint8Array } | null>
  execute(command: Command, uploads: File[], evidence: File[]): Promise<Outcome>
}
