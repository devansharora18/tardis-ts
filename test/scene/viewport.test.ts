import { describe, expect, it } from 'vitest'
import { setViewport, useViewport } from '../../src/scene/index'

describe('viewport', () => {
  it('updates the shared width and height signals', () => {
    const viewport = useViewport()
    setViewport(1200, 800)
    expect(viewport.width()).toBe(1200)
    expect(viewport.height()).toBe(800)
    setViewport(0, -1)
    expect(viewport.width()).toBe(1200)
  })
})
