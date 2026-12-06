// Build the napi addon and place it at node/tardis.node.
//
// Usage: node scripts/build-node.mjs [--debug]
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)))
const debug = process.argv.includes('--debug')
const profile = debug ? 'debug' : 'release'
const lib = {
  linux: 'libblitz_spike.so',
  darwin: 'libblitz_spike.dylib',
  win32: 'blitz_spike.dll',
}[process.platform]

if (!lib) throw new Error(`unsupported platform: ${process.platform}`)

const args = [
  'build',
  '--manifest-path',
  path.join(root, 'native/Cargo.toml'),
  '-p',
  'blitz-spike',
  '--lib',
  '--features',
  'node',
]
if (!debug) args.push('--release')
execFileSync('cargo', args, { stdio: 'inherit' })

mkdirSync(path.join(root, 'node'), { recursive: true })
copyFileSync(
  path.join(root, 'native/target', profile, lib),
  path.join(root, 'node/tardis.node'),
)
console.log(`wrote node/tardis.node (${profile})`)
