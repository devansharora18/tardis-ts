// Build every complete docs snippet for web and native, then run the ones that
// call render. Run after `extract-snippets.ts` and `npm run build`.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const snippets = path.join(root, '.doc-snippets')
const out = path.join(snippets, 'build')
const cli = path.join(root, 'dist/bin/tardis-ts.js')

if (!fs.existsSync(cli)) {
  console.error('build the package first: npm run build')
  process.exit(1)
}
if (!fs.existsSync(snippets)) {
  console.error('extract the snippets first: extract-snippets.ts')
  process.exit(1)
}

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

const files = fs
  .readdirSync(snippets)
  .filter((name) => /\.(ts|tsx)$/.test(name))
  .sort()

const failures = []
let built = 0
let ran = 0
let skipped = 0

function run(args) {
  return execFileSync(process.execPath, [cli, ...args], {
    stdio: 'pipe',
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  })
}

for (const file of files) {
  const entry = path.join(snippets, file)
  const source = fs.readFileSync(entry, 'utf8')
  // Compiler snippets run under Node and import built-ins the app bundler cannot
  // resolve. tsc already typechecks them.
  if (/tardis-ts\/compiler/.test(source)) {
    skipped += 1
    continue
  }
  const dir = path.join(out, file.replace(/\.(ts|tsx)$/, ''))
  fs.mkdirSync(dir, { recursive: true })
  try {
    run(['build', entry, '--target', 'web', '--out', path.join(dir, 'web/app.js')])
    run(['build', entry, '--out', path.join(dir, 'native/app.js')])
    built += 1
    const hostOwned = /__tardis_ts_flush|typeof document|\bdocument\b/.test(source)
    if (/\brender\(/.test(source) && !/\bfetch\(/.test(source) && !hostOwned) {
      run(['screenshot', entry, '-o', path.join(dir, 'native.png'), '--width', '800', '--height', '600'])
      const png = path.join(dir, 'native.png')
      if (!fs.existsSync(png) || fs.statSync(png).size === 0) {
        throw new Error('screenshot missing or empty')
      }
      ran += 1
    }
  } catch (error) {
    const detail =
      error && typeof error === 'object' && 'stderr' in error
        ? String(error.stderr).trim().split('\n').slice(-3).join(' | ')
        : error instanceof Error
          ? error.message
          : String(error)
    failures.push(`${file}: ${detail}`)
  }
}

if (failures.length > 0) {
  console.error(`snippet checks failed:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`snippets: ${built} built for web and native, ${ran} rendered, ${skipped} compiler-only`)
