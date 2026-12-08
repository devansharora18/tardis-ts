import type { SceneNode } from './types'

/**
 * Replace an image node with raw RGBA pixels. Native hosts install
 * `__tardis_ts_image`; the web host returns false and callers use a data URL.
 */
export function setImagePixels(
  node: SceneNode,
  width: number,
  height: number,
  pixels: Uint8Array
): boolean {
  const host = (globalThis as unknown as Record<string, unknown>)['__tardis_ts_image']
  if (typeof host !== 'function') return false
  const result = (
    host as (id: number, width: number, height: number, pixels: Uint8Array) => boolean | void
  )(node.id, width, height, pixels)
  return result !== false
}
