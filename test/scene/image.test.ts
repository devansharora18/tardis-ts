import { afterEach, describe, expect, it, vi } from 'vitest'
import { setImagePixels, type SceneNode } from '../../src/scene/index'

const host = () => (globalThis as Record<string, unknown>)['__tardis_ts_image']

afterEach(() => {
  delete (globalThis as Record<string, unknown>)['__tardis_ts_image']
})

describe('setImagePixels', () => {
  it('sends raw RGBA to the native host', () => {
    const write = vi.fn()
    ;(globalThis as Record<string, unknown>)['__tardis_ts_image'] = write
    const pixels = Uint8Array.from([255, 0, 0, 255])
    expect(setImagePixels({ id: 9 } as SceneNode, 1, 1, pixels)).toBe(true)
    expect(write).toHaveBeenCalledWith(9, 1, 1, pixels)
  })

  it('returns false without a native host', () => {
    expect(host()).toBeUndefined()
    expect(setImagePixels({ id: 1 } as SceneNode, 1, 1, new Uint8Array(4))).toBe(false)
  })
})
