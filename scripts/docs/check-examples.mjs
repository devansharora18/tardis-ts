// Build every docs recipe for web and native, then capture a native PNG.
// Run after `npm run build`.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const root = path.resolve('.')
const recipes = path.join(root, 'examples/docs/recipes')
const out = path.join(root, '.docs-check')
const cli = path.join(root, 'dist/bin/tardis-ts.js')

if (!fs.existsSync(cli)) {
  console.error('build the package first: npm run build')
  process.exit(1)
}

fs.rmSync(out, { recursive: true, force: true })
const failures = []
const dirs = fs
  .readdirSync(recipes, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort()

for (const name of dirs) {
  const entry = path.join(recipes, name, 'app.tsx')
  if (!fs.existsSync(entry)) {
    failures.push(`${name}: missing app.tsx`)
    continue
  }
  const dir = path.join(out, name)
  fs.mkdirSync(dir, { recursive: true })
  try {
    execFileSync(process.execPath, [cli, 'build', entry, '--target', 'web', '--out', path.join(dir, 'web/app.js')], { stdio: 'ignore' })
    execFileSync(process.execPath, [cli, 'build', entry, '--out', path.join(dir, 'native/app.js')], { stdio: 'ignore' })
    const png = path.join(recipes, name, 'screenshot.png')
    execFileSync(
      process.execPath,
      [cli, 'screenshot', entry, '-o', png, '--width', '800', '--height', '600'],
      { stdio: 'ignore' },
    )
    if (!fs.existsSync(png) || fs.statSync(png).size === 0) {
      failures.push(`${name}: screenshot missing or empty`)
    } else {
      console.log(`✓ ${name}`)
    }
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

if (failures.length > 0) {
  console.error(`recipe checks failed:\n${failures.join('\n')}`)
  process.exit(1)
}
console.log(`recipes: ${dirs.length} built and screenshotted`)
