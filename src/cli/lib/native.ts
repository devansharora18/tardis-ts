import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ENTRY_CANDIDATES = [
  'app.tsx',
  'src/app.tsx',
  'index.tsx',
  'src/index.tsx',
]

export function findEntry(cwd: string, explicit?: string): string {
  if (explicit) {
    const entry = path.resolve(cwd, explicit)
    if (!fs.existsSync(entry)) {
      throw new Error(`Entry not found: ${entry}`)
    }
    return entry
  }
  for (const candidate of ENTRY_CANDIDATES) {
    const entry = path.join(cwd, candidate)
    if (fs.existsSync(entry)) return entry
  }
  throw new Error(
    `No app entry found. Create app.tsx, or pass a path: tardis-ts build src/main.tsx`
  )
}

export function nativeBinaryCandidates(
  cwd: string,
  here: string,
  platform = process.platform,
  arch = process.arch
): string[] {
  const exe = platform === 'win32' ? '.exe' : ''
  const target = `${platform}-${arch}`
  // Installed layout: .../@devansharora18/tardis-ts/dist/bin -> ../../../ is
  // the @devansharora18 scope directory.
  return [
    path.resolve(
      cwd,
      `node_modules/@devansharora18/tardis-ts-${target}/bin/tardis-ts-native${exe}`
    ),
    path.resolve(here, `../../../tardis-ts-${target}/bin/tardis-ts-native${exe}`),
    path.resolve(cwd, `native/target/release/tardis-ts-native${exe}`),
    path.resolve(cwd, `native/target/debug/tardis-ts-native${exe}`),
    path.resolve(here, `../../native/target/release/tardis-ts-native${exe}`),
    path.resolve(here, `../../native/target/debug/tardis-ts-native${exe}`),
    path.resolve(here, `../../../native/target/release/tardis-ts-native${exe}`),
    path.resolve(here, `../../../native/target/debug/tardis-ts-native${exe}`),
    path.resolve(cwd, `node_modules/.bin/tardis-ts-native${exe}`),
    path.resolve(here, `../bin/tardis-ts-native${exe}`),
  ]
}

export function findNativeBinary(cwd: string): string {
  if (process.env['TARDIS_TS_NATIVE_BIN']) {
    return process.env['TARDIS_TS_NATIVE_BIN']
  }
  const here = path.dirname(fileURLToPath(import.meta.url))
  const platform = `${process.platform}-${process.arch}`
  const candidates = nativeBinaryCandidates(cwd, here)
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate
  }
  throw new Error(
    'Native runtime not found.\n' +
      `  Platform package: @devansharora18/tardis-ts-${platform}\n` +
      '  In an installed app:\n' +
      '    cargo build --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml\n' +
      '  In the Tardis TS repo:\n' +
      '    cargo build --manifest-path native/Cargo.toml\n' +
      '  Or set TARDIS_TS_NATIVE_BIN to the binary path.'
  )
}

/** Feature list reported by the native binary; empty for an old build. */
export function nativeFeatures(binary: string): string[] {
  try {
    const out = execFileSync(binary, ['--features'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1000,
    })
    return out.trim().split(',')
  } catch {
    return []
  }
}
