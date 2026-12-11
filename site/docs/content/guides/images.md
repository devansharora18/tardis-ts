---
title: Images and canvas
description: Draw images on web with src, and raw pixels on native with setImagePixels.
group: Guides
order: 12
---

# Images and canvas

Images are one scene node. The web host maps it to `<img>`; the native host draws
RGBA pixels you supply.

## Web: `src`

`<img>` accepts `src` and `fit`. `fit` maps to CSS `object-fit` and defaults to
`cover`. `src` can be a URL or a data URL.

```tsx
import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'

const DOT =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

function App() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <img
        src={DOT}
        fit="contain"
        style={{ width: 240, height: 160, backgroundColor: "#f4f4f0" }}
      />
    </main>
  )
}

render(<App />)
```

## Native: raw pixels

The native renderer has no image decoder. It ignores `src` and draws the buffer
passed to `setImagePixels`. Build the node with `jsx` so you keep the handle.

```tsx
import { jsx, render, setImagePixels } from '@devansharora18/tardis-ts/scene'

function Swatch() {
  const size = 2
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 224
    pixels[i + 1] = 122
    pixels[i + 2] = 95
    pixels[i + 3] = 255
  }
  const node = jsx('img', { style: { width: 96, height: 96 } })
  setImagePixels(node, size, size, pixels)
  return node
}

render(<Swatch />)
```

Pixels are RGBA, row-major, 4 bytes per pixel. `setImagePixels` returns `false`
when no native host installed `__tardis_ts_image`, which is the case on web.

## Canvas

`<canvas>` creates the same image node. On native, draw into it with
`setImagePixels`, one call per frame. On web, the host does not paint into a
`<canvas>` element; render a data URL through `<img>` instead.

## Limits

- Native has no `src` loader, so a URL alone shows nothing.
- `fit` is web-only. Native scales the buffer to the node box.
- There is no image measurement. Give the node a width and height.
- Web: `setImagePixels` returns `false`; use a data URL.

## See also

- [Patch protocol](../reference/patch-protocol.md)
- [setImagePixels](../reference/api/setImagePixels.md)
