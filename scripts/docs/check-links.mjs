// Check internal docs links and heading anchors.
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const content = path.join(root, 'site/docs/content')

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

function slugify(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

const pages = new Map()
for (const file of walk(content)) {
  const relative = path.relative(content, file).split(path.sep).join('/')
  const source = fs.readFileSync(file, 'utf8').replace(/^---\n[\s\S]*?\n---\n?/, '')
  const anchors = new Set(
    [...source.matchAll(/^#{1,4}\s+(.+)$/gm)].map((match) => slugify(match[1]))
  )
  pages.set(relative, anchors)
}

const failures = []
for (const [relative, anchors] of pages) {
  const source = fs.readFileSync(path.join(content, relative), 'utf8')
  const lines = source.split('\n')
  let fenced = false
  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      fenced = !fenced
      continue
    }
    if (fenced) continue
    for (const match of line.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
      const label = match[1]
      const target = match[2]
      if (/^(https?:|mailto:|tel:)/i.test(target)) continue
      const [rawPath, anchor] = target.split('#')
      if (rawPath === '') {
        if (anchor && !anchors.has(anchor)) {
          failures.push(`${relative}: missing anchor #${anchor} for "${label}"`)
        }
        continue
      }
      const dir = relative.includes('/') ? relative.split('/').slice(0, -1) : []
      const stack = [...dir]
      for (const part of rawPath.split('/')) {
        if (!part || part === '.') continue
        if (part === '..') stack.pop()
        else stack.push(part)
      }
      const resolved = stack.join('/')
      if (resolved.endsWith('.md')) {
        const file = resolved
        if (!pages.has(file)) {
          failures.push(`${relative}: missing page ${resolved} for "${label}"`)
        } else if (anchor && !pages.get(file)?.has(anchor)) {
          failures.push(`${relative}: missing anchor #${anchor} in ${file}`)
        }
      } else if (resolved.endsWith('.png')) {
        const name = path.basename(resolved, '.png')
        const shot = path.join(root, 'examples/docs/recipes', name, 'screenshot.png')
        if (!fs.existsSync(shot)) {
          failures.push(`${relative}: missing screenshot ${resolved}`)
        }
      } else {
        const repoFile = path.join(root, resolved)
        if (!fs.existsSync(repoFile)) {
          failures.push(`${relative}: missing file ${resolved}`)
        }
      }
    }
  }
}

if (failures.length > 0) {
  console.error(`docs links failed:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`docs links: ${pages.size} pages checked`)
