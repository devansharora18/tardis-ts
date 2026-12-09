import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { readAppConfig } from '../../src/cli/lib/config'

const dirs: string[] = []

function appDir(config: unknown): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-config-'))
  dirs.push(dir)
  fs.writeFileSync(path.join(dir, 'app.tsx'), '')
  fs.writeFileSync(path.join(dir, 'tardis.json'), JSON.stringify(config))
  return dir
}

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

describe('app config', () => {
  it('reads the desktop host and window size', () => {
    const dir = appDir({
      desktop: 'webview',
      width: 1440,
      height: 900,
      title: 'Tardis Word',
    })
    expect(readAppConfig(path.join(dir, 'app.tsx'))).toEqual({
      desktop: 'webview',
      width: 1440,
      height: 900,
      title: 'Tardis Word',
    })
  })

  it('defaults to an empty config', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-config-'))
    dirs.push(dir)
    expect(readAppConfig(path.join(dir, 'app.tsx'))).toEqual({})
  })

  it('rejects an unknown desktop host', () => {
    const dir = appDir({ desktop: 'electron' })
    expect(() => readAppConfig(path.join(dir, 'app.tsx'))).toThrow(
      'desktop must be "native" or "webview"'
    )
  })
})
