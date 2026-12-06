export type Entry = {
  name: string
  path: string
  dir: boolean
  depth: number
  language?: string
  icon?: string
  tone?: string
}

export function metaFor(file: string): { language: string; icon: string; tone: string }
export function isTextPath(file: string): boolean
