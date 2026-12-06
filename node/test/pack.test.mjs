import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { test } from 'node:test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('../..', import.meta.url)))
const hasDisplay = Boolean(process.env.DISPLAY)
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

test('create-tardis-desktop writes a runnable project', () => {
  const out = mkdtempSync(path.join(tmpdir(), 'tardis-scaffold-'))
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'packages/create-tardis-desktop/index.mjs'), out],
    { cwd: root, encoding: 'utf8', timeout: 15000 },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const pkg = JSON.parse(readFileSync(path.join(out, 'package.json'), 'utf8'))
  assert.equal(pkg.dependencies['tardis-desktop'], `file:${root}`)
  assert.equal(pkg.scripts.dev, 'tardis app.tsx --dev')
  assert.equal(readFileSync(path.join(out, '.npmrc'), 'utf8'), 'install-links=true\n')
  assert.ok(existsSync(path.join(out, 'app.tsx')))
  rmSync(out, { recursive: true, force: true })
})

test('tardis-pack produces a launcher and a capture', { skip: !hasDisplay }, () => {
  const out = mkdtempSync(path.join(tmpdir(), 'tardis-pack-'))
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis-pack.mjs'),
      'examples/native-react/app.mjs',
      '--out',
      out,
      '--no-tar',
    ],
    { cwd: root, encoding: 'utf8', timeout: 30000 },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  for (const file of ['tardis', 'app/app.mjs', 'bin/tardis.mjs', 'node/tardis.node']) {
    assert.ok(existsSync(path.join(out, file)), file)
  }
  assert.ok((statSync(path.join(out, 'tardis')).mode & 0o111) !== 0)

  const pngPath = path.join(out, 'capture.png')
  const run = spawnSync(
    path.join(out, 'tardis'),
    ['--screenshot', pngPath, '--frames', '2'],
    {
      cwd: out,
      env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
      encoding: 'utf8',
      timeout: 15000,
    },
  )
  assert.equal(run.status, 0, run.stderr || run.stdout)
  const png = readFileSync(pngPath)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 1280)
  assert.equal(png.readUInt32BE(20), 800)
  rmSync(out, { recursive: true, force: true })
})

test(
  'tardis-pack builds a runnable AppImage',
  { skip: !hasDisplay || !process.env.APPIMAGETOOL || process.env.TARDIS_TEST_APPIMAGE !== '1' },
  () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'tardis-appimage-'))
  const name = `tardis-test-${process.pid}`
  const out = path.join(dir, 'dist')
  const result = spawnSync(
    process.execPath,
    [
      path.join(root, 'bin/tardis-pack.mjs'),
      'examples/native-react/app.mjs',
      '--out',
      out,
      '--no-tar',
      '--appimage',
      '--name',
      name,
    ],
    { cwd: root, encoding: 'utf8', timeout: 60000 },
  )
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const appImage = path.join(dir, `${name}.AppImage`)
  assert.ok(existsSync(appImage))

  const pngPath = path.join(dir, 'capture.png')
  const run = spawnSync(appImage, ['--screenshot', pngPath, '--frames', '2'], {
    cwd: dir,
    env: { ...process.env, WINIT_UNIX_BACKEND: 'x11' },
    encoding: 'utf8',
    timeout: 20000,
  })
  assert.equal(run.status, 0, run.stderr || run.stdout)
  const png = readFileSync(pngPath)
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  rmSync(dir, { recursive: true, force: true })
})

test(
  'tardis-pack builds an RPM',
  { skip: !hasDisplay || process.env.TARDIS_TEST_RPM !== '1' },
  () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'tardis-rpm-'))
    const name = `tardis-rpm-test-${process.pid}`
    const out = path.join(dir, 'dist')
    const build = spawnSync(
      process.execPath,
      [
        path.join(root, 'bin/tardis-pack.mjs'),
        'bench/desktop/app.mjs',
        '--out',
        out,
        '--no-tar',
        '--rpm',
        '--name',
        name,
      ],
      { cwd: root, encoding: 'utf8', timeout: 120000 },
    )
    assert.equal(build.status, 0, build.stderr || build.stdout)
    const rpm = path.join(dir, `${name}-0.0.0-1.x86_64.rpm`)
    assert.ok(existsSync(rpm))
    const requires = spawnSync('rpm', ['-qpR', rpm], { encoding: 'utf8' })
    assert.match(requires.stdout, /nodejs >= 20/)
    const files = spawnSync('rpm', ['-qlp', rpm], { encoding: 'utf8' })
    assert.match(files.stdout, new RegExp(`/opt/${name}/tardis`))
    rmSync(dir, { recursive: true, force: true })
  },
)
