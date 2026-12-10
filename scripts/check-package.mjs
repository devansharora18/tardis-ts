#!/usr/bin/env node
// Pack the root package, install the tarball in a clean project, create an app,
// and build it for web. This is the npm-facing smoke test.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = path.resolve('.')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-package-'))
const app = path.join(temp, 'app')
fs.mkdirSync(app, { recursive: true })

function run(command, args, cwd = root) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

try {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  const packed = JSON.parse(
    run(npm, ['pack', '--json', '--pack-destination', temp])
  )[0]
  const tarball = path.join(temp, packed.filename)
  const entries = new Set(packed.files.map((file) => file.path))
  for (const required of [
    'dist/index.mjs',
    'dist/scene/index.mjs',
    'dist/web/index.mjs',
    'dist/ssr/index.mjs',
    'dist/compiler/index.mjs',
    'dist/bin/tardis-ts.js',
    'dist/src/index.d.ts',
    'native/Cargo.toml',
    'AGENTS.md',
    'CLAUDE.md',
    'docs/llms.txt',
  ]) {
    if (!entries.has(required)) throw new Error(`missing ${required}`)
  }
  if ([...entries].some((entry) => entry.startsWith('dist/bin/src/'))) {
    throw new Error('packed duplicate CLI declarations')
  }

  run(npm, ['init', '-y'], app)
  run(npm, ['install', tarball, '--ignore-scripts', '--no-audit', '--no-fund'], app)
  const bin = path.join(
    app,
    process.platform === 'win32'
      ? 'node_modules/.bin/tardis-ts.cmd'
      : 'node_modules/.bin/tardis-ts'
  )
  run(bin, ['--help'], app)
  run(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['--no-install', '@devansharora18/tardis-ts', '--help'],
    app
  )
  run(bin, ['create', 'demo', '--yes', '--platform', 'web', '--template', 'counter'], app)
  run(bin, ['build', 'demo/app.tsx', '--target', 'web', '--out', 'demo/dist/web/app.js'], app)
  const tsc = path.join(
    app,
    process.platform === 'win32'
      ? 'node_modules/.bin/tsc.cmd'
      : 'node_modules/.bin/tsc'
  )
  run(tsc, ['--noEmit', '-p', 'demo/tsconfig.json'], app)
  const shell = path.join(app, 'demo/dist/web/index.html')
  if (!fs.existsSync(shell)) throw new Error('web shell missing')
  console.log(
    `package check: ${packed.filename} (${(packed.size / 1024).toFixed(1)} KB), ` +
      `${packed.entryCount} files, web build ok`
  )
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
