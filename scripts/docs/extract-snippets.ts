// Extract TSX/TS fences from the docs and typecheck the complete ones.
// `// fragment` blocks and Signature blocks are skipped.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const root = path.resolve('.')
const content = path.join(root, 'site/docs/content')
const out = path.join(root, '.doc-snippets')

function walk(dir: string): string[] {
  const files: string[] = []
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

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })
let complete = 0
let fragments = 0
for (const file of walk(content)) {
  const source = fs.readFileSync(file, 'utf8')
  const relative = path.relative(content, file).replace(/\.md$/, '').split(path.sep).join('-')
  const lines = source.split('\n')
  let heading = ''
  let index = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    const headingMatch = /^##\s+(.+)$/.exec(line)
    if (headingMatch) heading = headingMatch[1]!.trim()
    const fence = /^```(tsx|ts)$/.exec(line)
    if (!fence) continue
    const language = fence[1]!
    const code: string[] = []
    i += 1
    while (i < lines.length && !/^```/.test(lines[i] ?? '')) {
      code.push(lines[i] ?? '')
      i += 1
    }
    index += 1
    const body = code.join('\n').trimEnd()
    if (relative.startsWith('recipes-')) {
      fragments += 1
      continue
    }
    if (heading === 'Signature' || /^\s*\/\/ fragment\b/m.test(code[0] ?? '')) {
      fragments += 1
      continue
    }
    const module = /^\s*(import|export)\b/m.test(body) ? body : `${body}\n\nexport {}`
    fs.writeFileSync(path.join(out, `${relative}-${index}.${language}`), module + '\n')
    complete += 1
  }
}

const config = {
  compilerOptions: {
    target: 'ES2020',
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'preserve',
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    types: [],
    lib: ['ES2020', 'DOM'],
    baseUrl: root,
    paths: {
      '@devansharora18/tardis-ts/scene': ['dist/src/scene/index.d.ts'],
      '@devansharora18/tardis-ts/web': ['dist/src/web/index.d.ts'],
      '@devansharora18/tardis-ts/ssr': ['dist/src/ssr/index.d.ts'],
      '@devansharora18/tardis-ts/compiler': ['dist/src/compiler/index.d.ts'],
    },
  },
  include: ['**/*.ts', '**/*.tsx'],
}
fs.writeFileSync(path.join(out, 'tsconfig.json'), JSON.stringify(config, null, 2) + '\n')

console.log(`snippets: ${complete} complete, ${fragments} fragments`)
try {
  execFileSync(path.join(root, 'node_modules/.bin/tsc'), ['-p', path.join(out, 'tsconfig.json')], {
    stdio: 'inherit',
  })
} catch {
  console.error('docs snippets do not typecheck')
  process.exit(1)
}
