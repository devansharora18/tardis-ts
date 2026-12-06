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
export function listWorkspace(root: string): Entry[]
export function readText(root: string, rel: string): string
export function writeText(root: string, rel: string, text: string): void
