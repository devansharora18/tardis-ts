import { describe, expect, it } from 'vitest'
import path from 'node:path'
import { nativeBinaryCandidates } from '../../src/cli/lib/native'
import { nativeRunArgs, webviewRunArgs } from '../../src/cli/commands/run'

describe('native binary resolution', () => {
  it('finds the platform package next to an installed scope', () => {
    const here = path.resolve('/app/node_modules/@devansharora18/tardis-ts/dist/bin')
    const candidates = nativeBinaryCandidates('/app', here, 'linux', 'x64')
    expect(candidates[0]).toBe(
      path.resolve(
        '/app/node_modules/@devansharora18/tardis-ts-linux-x64/bin/tardis-ts-native'
      )
    )
    expect(candidates[1]).toBe(
      path.resolve(
        '/app/node_modules/@devansharora18/tardis-ts-linux-x64/bin/tardis-ts-native'
      )
    )
  })

  it('uses the exe suffix on windows', () => {
    const here = path.resolve('C:/app/node_modules/@devansharora18/tardis-ts/dist/bin')
    const candidates = nativeBinaryCandidates('C:/app', here, 'win32', 'x64')
    expect(candidates[0].endsWith('tardis-ts-native.exe')).toBe(true)
    expect(candidates[0]).toContain('tardis-ts-win32-x64')
  })
})

describe('native run arguments', () => {
  it('forwards scale and backend', () => {
    expect(
      nativeRunArgs('/tmp/app.js', {
        width: 640,
        height: 480,
        scale: 2,
        backend: 'wgpu',
      })
    ).toEqual([
      '--bundle',
      '/tmp/app.js',
      '--width',
      '640',
      '--height',
      '480',
      '--scale',
      '2',
      '--backend',
      'wgpu',
    ])
  })

  it('runs the web build in a webview', () => {
    expect(
      webviewRunArgs('http://localhost:4174', {
        width: 1440,
        height: 900,
        title: 'Tardis Word',
      })
    ).toEqual([
      '--webview',
      'http://localhost:4174',
      '--width',
      '1440',
      '--height',
      '900',
      '--title',
      'Tardis Word',
    ])
  })
})
