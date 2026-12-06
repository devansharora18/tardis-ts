import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, rmSync } from 'node:fs'
import { test } from 'node:test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const hasDisplay = Boolean(process.env.DISPLAY)
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

test('tardis runner opens a native React app and captures it', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-desktop-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'bin/tardis.mjs'), 'examples/native-react/app.mjs', '--screenshot', out, '--frames', '5'],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 15000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  rmSync(out, { force: true })
})

test('tardis --dev loads a TSX app through Vite', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-desktop-vite-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/native-react/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '5',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  rmSync(out, { force: true })
})

test('the dashboard example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-dashboard-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/dashboard/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 20000, `dashboard capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the editor example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-editor-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/editor/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 50000, `editor capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the docs example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-docs-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/docs/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 50000, `docs capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the landing example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-landing-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/landing/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 50000, `landing capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the terminal example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-terminal-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/terminal/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 20000, `terminal capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the file manager example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-files-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/file-manager/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 30000, `file manager capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the chat example renders', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-chat-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/chat/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '6',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 30000, `chat capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})

test('the gallery example renders images', { skip: !hasDisplay }, () => {
  const out = `/tmp/tardis-gallery-${process.pid}.png`
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis.mjs'),
      'examples/gallery/app.tsx',
      '--dev',
      '--screenshot',
      out,
      '--frames',
      '8',
    ],
    {
      cwd: root,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 30000,
    },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const png = readFileSync(out)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  assert.ok(png.length > 100000, `gallery capture was only ${png.length} bytes`)
  rmSync(out, { force: true })
})
