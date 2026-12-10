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
      throw new Error(
      `Entry not found: ${entry}\n` +
        `  Cause: the explicit entry path does not exist.\n` +
        `  Fix: pass an existing app.tsx or omit the entry.\n` +
        `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#entry-not-found`
    )
    }
    return entry
  }
  for (const candidate of ENTRY_CANDIDATES) {
    const entry = path.join(cwd, candidate)
    if (fs.existsSync(entry)) return entry
  }
  throw new Error(
    `No app entry found.\n` +
      `  Cause: app.tsx, src/app.tsx, index.tsx, and src/index.tsx are missing.\n` +
      `  Fix: create app.tsx or pass a path: tardis-ts build src/main.tsx\n` +
      `  Docs: ${'https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md'}#no-app-entry`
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
    if (!fs.existsSync(candidate)) continue
    if (process.platform !== 'win32') {
      try {
        const mode = fs.statSync(candidate).mode
        if ((mode & 0o111) === 0) fs.chmodSync(candidate, 0o755)
      } catch {
        // Read-only installs keep their mode; spawn will report the error.
      }
    }
    return candidate
  }
  throw new Error(
    'Native runtime not found.\n' +
      '  Cause: no platform binary and no local cargo build.\n' +
      '  Fix: install the optional platform package, build with cargo, or set TARDIS_TS_NATIVE_BIN.\n' +
      `  Platform package: @devansharora18/tardis-ts-${platform}\n` +
      '  In an installed app:\n' +
      '    cargo build --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml\n' +
      '  In the Tardis TS repo:\n' +
      '    cargo build --manifest-path native/Cargo.toml\n' +
      '  Or set TARDIS_TS_NATIVE_BIN to the binary path.\n' +
      `  Docs: https://github.com/devansharora18/tardis-ts/blob/main/site/docs/content/reference/errors.md#native-runtime-missing`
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
