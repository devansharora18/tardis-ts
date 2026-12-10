#!/usr/bin/env node
// Thin initializer: forward to the installed Tardis TS CLI.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)
const here = path.dirname(fileURLToPath(import.meta.url))
const self = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8'))
const args = process.argv.slice(2)

if (args.includes('--version') || args.includes('-v')) {
  console.log(self.version)
  process.exit(0)
}
if (args.includes('--help') || args.includes('-h')) {
  console.log(`Usage: create-tardis-app [directory] [options]

Options:
  --platform <native|web|both>
  --styling <default|tailwind>
  --template <counter|form|sheet>
  --pm <npm|pnpm|yarn|bun>
  --install
  --git
  --yes
  --force`)
  process.exit(0)
}

let cli
try {
  cli = path.join(
    path.dirname(require.resolve('@devansharora18/tardis-ts/package.json')),
    'dist/bin/tardis-ts.js'
  )
} catch {
  console.error('create-tardis-app: @devansharora18/tardis-ts is not installed')
  process.exit(1)
}

const result = spawnSync(process.execPath, [cli, 'create', ...args], {
  stdio: 'inherit',
})
process.exit(result.status ?? 1)
