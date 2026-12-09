// Lint published docs prose. Fails on banned words, long sentences,
// wrong product names, and TODO markers.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const content = path.join(root, 'site/docs/content')
const banned = [
  'blazing', 'lightning', 'seamless', 'effortless', 'powerful', 'robust',
  'revolutionary', 'game-changing', 'next-generation', 'cutting-edge', 'modern',
  'unleash', 'supercharge', 'empower', 'elevate', 'leverage', 'delightful',
  'magic', 'simply', 'just', 'best-in-class', 'world-class',
]

function walk(dir) {
  const files = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '_notes') continue
      files.push(...walk(full))
    } else if (entry.name.endsWith('.md')) {
      files.push(full)
    }
  }
  return files
}

const failures = []
for (const file of walk(content)) {
  const relative = path.relative(content, file)
  const source = fs.readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n?/, '')
  const lines = source.split('\n')
  let fenced = false
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim()
    if (/^```/.test(line)) {
      fenced = !fenced
      continue
    }
    if (fenced || !line || line.startsWith('#') || line.startsWith('|')) continue
    if (line.startsWith('- ') || /^\d+\.\s/.test(line)) {
      // Lists are prose too.
    }
    const text = line
      .replace(/`[^`]*`/g, '')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
    const lower = text.toLowerCase()
    for (const word of banned) {
      if (new RegExp(`\\b${word.replace('-', '\\-')}\\b`, 'i').test(lower)) {
        failures.push(`${relative}:${index + 1}: banned word "${word}"`)
      }
    }
    if (/TardisTS|Tardis\.ts|TARDIS/.test(text)) {
      failures.push(`${relative}:${index + 1}: wrong product name`)
    }
    if (/\bTODO\b/.test(text)) {
      failures.push(`${relative}:${index + 1}: TODO in published page`)
    }
    if (line.startsWith('- ') || /^\d+\.\s/.test(line) || line.startsWith('>')) continue
    const sentences = text.split(/(?<=[.!?])\s+/)
    for (const sentence of sentences) {
      const words = sentence.split(/\s+/).filter(Boolean)
      if (words.length > 30) {
        failures.push(`${relative}:${index + 1}: ${words.length}-word sentence`)
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`docs prose failed:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log('docs prose: clean')
