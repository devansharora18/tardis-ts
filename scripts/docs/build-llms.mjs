// Build llms.txt and llms-full.txt from site/docs/content.
// Run after site/dist/docs exists. Fails if llms-full exceeds 600 KB.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const contentDir = path.join(root, 'site/docs/content')
const docsDist = path.join(root, 'site/dist/docs')
const rootDist = path.join(root, 'site/dist')

const GROUP_ORDER = new Map([
  ['Start', 1],
  ['Concepts', 2],
  ['Guides', 3],
  ['API', 4],
  ['Components', 5],
  ['Reference', 6],
  ['Recipes', 7],
])

function walk(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === '_notes') continue
      out.push(...walk(full))
    } else if (entry.name.endsWith('.md')) {
      out.push(full)
    }
  }
  return out
}

function parse(file) {
  const source = fs.readFileSync(file, 'utf8')
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(source)
  const meta = {}
  let body = source
  if (match) {
    body = source.slice(match[0].length)
    for (const line of match[1].split('\n')) {
      const index = line.indexOf(':')
      if (index === -1) continue
      meta[line.slice(0, index).trim()] = line
        .slice(index + 1)
        .trim()
        .replace(/^["']|["']$/g, '')
    }
  }
  return {
    meta,
    body: body.trim(),
    file: path.relative(contentDir, file).split(path.sep).join('/'),
  }
}

const pages = walk(contentDir).map(parse)
pages.sort((a, b) => {
  const group =
    (GROUP_ORDER.get(a.meta.group ?? 'Reference') ?? 99) -
    (GROUP_ORDER.get(b.meta.group ?? 'Reference') ?? 99)
  if (group !== 0) return group
  return Number(a.meta.order ?? 0) - Number(b.meta.order ?? 0)
})

const groups = new Map()
for (const page of pages) {
  const group = page.meta.group ?? 'Reference'
  if (!groups.has(group)) groups.set(group, [])
  groups.get(group).push(page)
}

const lines = [
  '# Tardis TS',
  '',
  '> TSX-native UI framework for native and web. Signals patch a retained scene tree.',
  '> A Rust renderer draws it natively; a DOM host draws it on web.',
  '> Pre-alpha: 2.0.0-alpha.0.',
  '',
]
for (const [group, items] of groups) {
  lines.push(`## ${group}`, '')
  for (const page of items) {
    const slug = page.file.replace(/\.md$/, '')
    lines.push(`- [${page.meta.title ?? slug}](${slug}.md): ${page.meta.description ?? ''}`)
  }
  lines.push('')
}
const index = lines.join('\n')
const full = pages
  .map((page) => page.body)
  .join('\n\n---\n\n')
  .trim()

const limit = 600 * 1024
if (Buffer.byteLength(full, 'utf8') > limit) {
  throw new Error('llms-full.txt exceeds 600 KB; split recipes into llms-recipes.txt')
}

fs.mkdirSync(docsDist, { recursive: true })
for (const dir of [
  docsDist,
  rootDist,
  path.join(root, 'site/docs/dist'),
  path.join(root, 'docs'),
]) {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'llms.txt'), index)
  fs.writeFileSync(path.join(dir, 'llms-full.txt'), full + '\n')
}
console.log(`docs: llms.txt (${pages.length} pages), llms-full.txt (${(Buffer.byteLength(full, 'utf8') / 1024).toFixed(1)} KB)`)
