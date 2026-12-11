// Fail when the public surface and the API pages disagree.
// Run: node --experimental-strip-types scripts/docs/check-coverage.ts
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'

const root = path.resolve('.')
const apiDir = path.join(root, 'site/docs/content/reference/api')
const entries = [
  ['@devansharora18/tardis-ts/scene', 'src/scene/index.ts'],
  ['@devansharora18/tardis-ts/web', 'src/web/index.ts'],
  ['@devansharora18/tardis-ts/ssr', 'src/ssr/index.ts'],
  ['@devansharora18/tardis-ts/compiler', 'src/compiler/index.ts'],
  ['@devansharora18/tardis-ts', 'src/index.ts'],
] as const

const options: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2020,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.Preserve,
  strict: true,
  skipLibCheck: true,
  esModuleInterop: true,
  baseUrl: root,
  paths: {
    '@devansharora18/tardis-ts/scene': ['src/scene/index.ts'],
    '@devansharora18/tardis-ts/web': ['src/web/index.ts'],
    '@devansharora18/tardis-ts/ssr': ['src/ssr/index.ts'],
    '@devansharora18/tardis-ts/compiler': ['src/compiler/index.ts'],
  },
}

const program = ts.createProgram(entries.map(([, file]) => path.join(root, file)), options)
const checker = program.getTypeChecker()
const names = new Set<string>()
for (const [, file] of entries) {
  const source = program.getSourceFile(path.join(root, file))
  const moduleSymbol = source ? checker.getSymbolAtLocation(source) : undefined
  if (!moduleSymbol) continue
  for (const exp of checker.getExportsOfModule(moduleSymbol)) names.add(exp.name)
}

const pages = fs
  .readdirSync(apiDir)
  .filter((file) => file.endsWith('.md') && !file.startsWith('_') && file !== 'index.md')
  .map((file) => file.replace(/\.md$/, ''))

const problems: string[] = []
for (const name of [...names].sort()) {
  if (!pages.includes(name)) {
    problems.push(`missing page: ${name}`)
    continue
  }
  const text = fs.readFileSync(path.join(apiDir, `${name}.md`), 'utf8')
  const body = text.replace(/^---[\s\S]*?---\s*/, '')
  const lines = body.split('\n').map((line) => line.trim())
  const title = lines.indexOf(`# ${name}`)
  const purpose = title >= 0 ? lines.slice(title + 1).find((line) => line.length > 0 && !line.startsWith('##')) : undefined
  if (!purpose) problems.push(`missing purpose: ${name}`)
  if (!body.includes('## Signature')) problems.push(`missing Signature: ${name}`)
  if (/follows the behaviour in its source and tests/.test(body)) {
    problems.push(`placeholder behaviour: ${name}`)
  }
  if (body.includes('## Parameters')) {
    if (!body.includes('## Returns')) problems.push(`missing Returns: ${name}`)
  } else if (!body.includes('## Members')) {
    problems.push(`missing Members: ${name}`)
  }
}

for (const page of pages) {
  if (!names.has(page)) problems.push(`page without export: ${page}`)
}

if (problems.length > 0) {
  console.error(`docs coverage failed:\n${problems.join('\n')}`)
  process.exit(1)
}
console.log(`docs coverage: ${names.size} exports, ${pages.length} pages`)
