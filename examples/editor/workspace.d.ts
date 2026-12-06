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
export function createFile(root: string, rel: string, text?: string): void
export function createDir(root: string, rel: string): void
export function renamePath(root: string, from: string, to: string): void
export function deletePath(root: string, rel: string): void
export function isTextPath(file: string): boolean
