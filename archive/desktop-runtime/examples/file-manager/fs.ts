import fs from 'node:fs'
import path from 'node:path'

export type Entry = {
  name: string
  path: string
  dir: boolean
  size: number
  modified: string
}

function inside(root: string, rel: string) {
  const base = path.resolve(root)
  const full = path.resolve(base, rel || '.')
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error(`outside root: ${rel}`)
  return full
}

export function listDir(root: string, rel = ''): Entry[] {
  const dir = inside(root, rel)
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .map((entry) => {
      const full = path.join(dir, entry.name)
      const stat = fs.statSync(full)
      return {
        name: entry.name,
        path: rel ? `${rel}/${entry.name}` : entry.name,
        dir: entry.isDirectory(),
        size: stat.size,
        modified: stat.mtime.toISOString().slice(0, 10),
      }
    })
    .sort((a, b) => {
      if (a.dir !== b.dir) return a.dir ? -1 : 1
      return a.name.localeCompare(b.name)
    })
}

export function formatSize(bytes: number, dir = false) {
  if (dir) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export function parentOf(rel: string) {
  return rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : ''
}

export function extensionOf(name: string) {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : ''
}
