#!/usr/bin/env node
// Build a relocatable Tardis app directory. The app is bundled with Vite; the
// runtime files, native addon and shared React packages are copied next to it,
// and a small launcher runs the app with the system Node binary.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const require = createRequire(import.meta.url)

const args = process.argv.slice(2)
const valueFlags = new Set(['--out'])
const appArg = args.find(
  (arg, index) => !arg.startsWith('--') && !valueFlags.has(args[index - 1]),
)
const value = (flag, fallback) => {
  const index = args.indexOf(flag)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}

if (!appArg) {
  console.error('usage: tardis-pack <app.tsx|app.mjs> [--out dist] [--no-tar] [--appimage]')
  process.exit(1)
}

const runtimeRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const appPath = path.resolve(appArg)
const out = path.resolve(value('--out', 'dist'))
const makeTar = !args.includes('--no-tar')
const makeAppImage = args.includes('--appimage')
const name = (value('--name', path.basename(path.dirname(appPath))) || 'tardis-app')
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/^-+|-+$/g, '')
const icon = path.resolve(value('--icon', path.join(runtimeRoot, 'assets/tardis-icon.png')))

if (!fs.existsSync(appPath)) {
  console.error(`missing app: ${appPath}`)
  process.exit(1)
}
if (out === path.parse(out).root || out === path.resolve('/') || out === process.cwd()) {
  console.error(`refusing to replace ${out}`)
  process.exit(1)
}
for (const required of ['bin/tardis.mjs', 'packages/react/index.mjs', 'node/tardis.node']) {
  if (!fs.existsSync(path.join(runtimeRoot, required))) {
    console.error(`missing runtime file: ${required} (run npm run build:node)`)
    process.exit(1)
  }
}

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out, { recursive: true })

const { build } = await import('vite')
await build({
  configFile: false,
  root: path.dirname(appPath),
  logLevel: 'error',
  build: {
    ssr: appPath,
    outDir: path.join(out, 'app'),
    emptyOutDir: true,
    copyPublicDir: false,
    minify: false,
    target: 'node20',
    rollupOptions: {
      external: ['react', 'react-dom', 'react-reconciler', 'scheduler', /^node:/],
      output: { entryFileNames: 'app.mjs', format: 'es' },
    },
  },
  ssr: { external: ['react', 'react-dom', 'react-reconciler', 'scheduler'] },
})

fs.mkdirSync(path.join(out, 'bin'), { recursive: true })
fs.copyFileSync(path.join(runtimeRoot, 'bin/tardis.mjs'), path.join(out, 'bin/tardis.mjs'))
fs.cpSync(path.join(runtimeRoot, 'packages/react'), path.join(out, 'packages/react'), {
  recursive: true,
})
fs.mkdirSync(path.join(out, 'node'), { recursive: true })
fs.copyFileSync(path.join(runtimeRoot, 'node/tardis.node'), path.join(out, 'node/tardis.node'))

const runtimePackages = ['react', 'react-reconciler', 'scheduler']
for (const name of runtimePackages) {
  let source
  try {
    source = path.dirname(require.resolve(`${name}/package.json`))
  } catch {
    console.error(`missing runtime package: ${name}`)
    process.exit(1)
  }
  fs.cpSync(source, path.join(out, 'node_modules', name), { recursive: true, dereference: true })
}

const launcher = path.join(out, 'tardis')
fs.writeFileSync(
  launcher,
  `#!/bin/sh
set -e
DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec "\${TARDIS_NODE:-node}" "$DIR/bin/tardis.mjs" "$DIR/app/app.mjs" "$@"
`,
)
fs.chmodSync(launcher, 0o755)

const manifest = {
  runtime: 'tardis-desktop',
  version: JSON.parse(fs.readFileSync(path.join(runtimeRoot, 'package.json'), 'utf8')).version,
  app: path.relative(out, path.join(out, 'app/app.mjs')),
  requires: { node: '>=20', os: 'linux' },
}
fs.writeFileSync(path.join(out, 'tardis.json'), `${JSON.stringify(manifest, null, 2)}\n`)

let tarPath = null
if (makeTar) {
  tarPath = `${out}.tar.gz`
  fs.rmSync(tarPath, { force: true })
  const result = spawnSync('tar', ['-czf', tarPath, '-C', path.dirname(out), path.basename(out)], {
    stdio: 'inherit',
  })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

let appImagePath = null
if (makeAppImage) {
  if (!fs.existsSync(icon)) {
    console.error(`missing icon: ${icon}`)
    process.exit(1)
  }
  const tool = value('--appimage-tool', process.env.APPIMAGETOOL ?? 'appimagetool')
  const toolPath = tool.includes(path.sep) ? path.resolve(tool) : tool
  if (toolPath.includes(path.sep) && !fs.existsSync(toolPath)) {
    console.error(`missing appimagetool: ${toolPath}`)
    process.exit(1)
  }

  const appDir = path.join(path.dirname(out), `${name}.AppDir`)
  fs.rmSync(appDir, { recursive: true, force: true })
  fs.mkdirSync(path.join(appDir, 'usr/lib', name), { recursive: true })
  fs.cpSync(out, path.join(appDir, 'usr/lib', name), { recursive: true })
  fs.copyFileSync(icon, path.join(appDir, `${name}.png`))
  fs.copyFileSync(icon, path.join(appDir, '.DirIcon'))
  fs.writeFileSync(
    path.join(appDir, 'AppRun'),
    `#!/bin/sh
set -e
HERE=\${APPDIR:-$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)}
exec "\${TARDIS_NODE:-node}" "$HERE/usr/lib/${name}/bin/tardis.mjs" "$HERE/usr/lib/${name}/app/app.mjs" "$@"
`,
  )
  fs.chmodSync(path.join(appDir, 'AppRun'), 0o755)
  fs.writeFileSync(
    path.join(appDir, `${name}.desktop`),
    `[Desktop Entry]
Type=Application
Name=${name}
Exec=${name}
Icon=${name}
Terminal=false
Categories=Development;
`,
  )
  fs.chmodSync(path.join(appDir, `${name}.desktop`), 0o755)

  appImagePath = path.join(path.dirname(out), `${name}.AppImage`)
  fs.rmSync(appImagePath, { force: true })
  const result = spawnSync(toolPath, ['--no-appstream', appDir, appImagePath], {
    stdio: 'inherit',
    env: { ...process.env, ARCH: 'x86_64', NO_STRIP: '1' },
  })
  fs.rmSync(appDir, { recursive: true, force: true })
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const size = (file) => `${(fs.statSync(file).size / 1024 / 1024).toFixed(1)} MB`
console.log(`packed ${appPath}`)
console.log(`  launcher ${launcher}`)
console.log(`  bundle   ${path.join(out, 'app/app.mjs')}`)
if (tarPath) console.log(`  tarball  ${tarPath} (${size(tarPath)})`)
if (appImagePath) console.log(`  appimage ${appImagePath} (${size(appImagePath)})`)
