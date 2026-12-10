#!/usr/bin/env node
// Pack the root package and create-tardis-app, install both in a clean project,
// and run the initializer. This checks the `npx create-tardis-app` path offline.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const root = path.resolve('.')
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-create-'))
const app = path.join(temp, 'app')
fs.mkdirSync(app, { recursive: true })
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

function run(command, args, cwd = root) {
  return execFileSync(command, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

try {
  const rootPack = JSON.parse(
    run(npm, ['pack', '--json', '--pack-destination', temp])
  )[0]
  const createPack = JSON.parse(
    run(npm, ['pack', '--json', '--pack-destination', temp], path.join(root, 'create-tardis-app'))
  )[0]
  const rootTarball = path.join(temp, rootPack.filename)
  const createTarball = path.join(temp, createPack.filename)
  run(npm, ['init', '-y'], app)
  run(
    npm,
    ['install', rootTarball, createTarball, '--ignore-scripts', '--no-audit', '--no-fund'],
    app
  )
  const create = path.join(
    app,
    process.platform === 'win32'
      ? 'node_modules/.bin/create-tardis-app.cmd'
      : 'node_modules/.bin/create-tardis-app'
  )
  run(create, ['demo', '--yes', '--platform', 'web', '--template', 'counter'], app)
  for (const file of ['app.tsx', 'pages/home/main.tsx', 'components/Counter.tsx', 'AGENTS.md', 'CLAUDE.md']) {
    if (!fs.existsSync(path.join(app, 'demo', file))) {
      throw new Error(`missing ${file}`)
    }
  }
  const tsc = path.join(
    app,
    process.platform === 'win32'
      ? 'node_modules/.bin/tsc.cmd'
      : 'node_modules/.bin/tsc'
  )
  run(tsc, ['--noEmit', '-p', 'demo/tsconfig.json'], app)
  console.log(
    `create check: ${createPack.filename} (${(createPack.size / 1024).toFixed(1)} KB), ` +
      `initializer, files, and typecheck ok`
  )
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
