import { createSignal } from './signals'

interface Size {
  width: number
  height: number
}

function initial(): Size {
  const preset = (globalThis as unknown as Record<string, unknown>)['__tardis_ts_viewport']
  if (preset && typeof preset === 'object') {
    const value = preset as Partial<Size>
    if (typeof value.width === 'number' && typeof value.height === 'number') {
      return { width: value.width, height: value.height }
    }
  }
  if (typeof window !== 'undefined' && window.innerWidth > 0) {
    return { width: window.innerWidth, height: window.innerHeight }
  }
  return { width: 800, height: 600 }
}

const start = initial()
const [width, setWidth] = createSignal(start.width)
const [height, setHeight] = createSignal(start.height)

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { useViewport } from '@devansharora18/tardis-ts'
 */
export function useViewport(): { width: () => number; height: () => number } {
  return { width, height }
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { setViewport } from '@devansharora18/tardis-ts'
 */
export function setViewport(nextWidth: number, nextHeight: number): void {
  if (!(nextWidth > 0) || !(nextHeight > 0)) return
  setWidth(Math.round(nextWidth))
  setHeight(Math.round(nextHeight))
}
