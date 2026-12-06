import fs from 'node:fs'
import path from 'node:path'
import { isTextPath, metaFor } from './meta.mjs'

const SKIP = new Set(['node_modules', 'dist', 'target', '.git'])

export function listWorkspace(root) {
  const out = []
  const walk = (dir, depth) => {
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    entries.sort((a, b) => {
      if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    for (const entry of entries) {
      if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue
      const full = path.join(dir, entry.name)
      const rel = path.relative(root, full).split(path.sep).join('/')
      if (entry.isDirectory()) {
        out.push({ name: entry.name, path: rel, dir: true, depth })
        walk(full, depth + 1)
      } else if (isTextPath(entry.name)) {
        out.push({ name: entry.name, path: rel, dir: false, depth, ...metaFor(entry.name) })
      }
    }
  }
  walk(path.resolve(root), 0)
  return out
}

function inside(root, rel) {
  const base = path.resolve(root)
  const full = path.resolve(base, rel)
  if (full !== base && !full.startsWith(base + path.sep)) throw new Error(`outside workspace: ${rel}`)
  return full
}

export function readText(root, rel) {
  const full = inside(root, rel)
  if (fs.statSync(full).size > 512 * 1024) throw new Error(`file too large: ${rel}`)
  return fs.readFileSync(full, 'utf8')
}

export function writeText(root, rel, text) {
  const full = inside(root, rel)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, text)
}

export function createFile(root, rel, text = '') {
  if (!isTextPath(rel)) throw new Error(`not a text file: ${rel}`)
  const full = inside(root, rel)
  if (fs.existsSync(full)) throw new Error(`already exists: ${rel}`)
  fs.mkdirSync(path.dirname(full), { recursive: true })
  fs.writeFileSync(full, text)
}

export function createDir(root, rel) {
  const full = inside(root, rel)
  if (full === path.resolve(root)) throw new Error('cannot create the workspace root')
  fs.mkdirSync(full, { recursive: true })
}

export function renamePath(root, from, to) {
  if (!from || !to) throw new Error('empty path')
  const source = inside(root, from)
  const target = inside(root, to)
  if (source === path.resolve(root)) throw new Error('cannot rename the workspace root')
  if (source === target) return
  if (fs.existsSync(target)) throw new Error(`already exists: ${to}`)
  if (fs.statSync(source).isFile() && !isTextPath(to)) throw new Error(`not a text file: ${to}`)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.renameSync(source, target)
}

export function deletePath(root, rel) {
  if (!rel) throw new Error('empty path')
  const full = inside(root, rel)
  if (full === path.resolve(root)) throw new Error('cannot delete the workspace root')
  fs.rmSync(full, { recursive: true, force: true })
}
