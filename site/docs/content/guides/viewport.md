---
title: Viewport
description: Read the window size and set it from a host or test.
group: Guides
order: 15
---

# Viewport

`useViewport()` returns two getters. The web host updates them on resize; native
uses the window size or the preset from the host.

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useViewport } from '@devansharora18/tardis-ts/scene'

function App() {
  const { width, height } = useViewport()
  return (
    <main style={{ padding: 32, gap: 8 }}>
      <h1>{width} x {height}</h1>
    </main>
  )
}

render(<App />)
```

The getters update the text in place. Do not copy them into local state.

## Setting the size

`setViewport(width, height)` rounds and clamps to positive values. Call it from a
host, a test, or a toolbar that resizes a preview pane.

```ts
import { setViewport } from '@devansharora18/tardis-ts/scene'

setViewport(1024, 768)
```

## Where the initial size comes from

1. `globalThis.__tardis_ts_viewport = { width, height }` when a host sets it.
2. `window.innerWidth` and `window.innerHeight` in a browser.
3. `800 x 600` otherwise.

The web host installs the preset and a `resize` listener when it starts.

## Limits

- Native has no resize listener of its own; the window host sends resize events.
- Headless screenshots use the `--width` and `--height` flags as the preset.

## See also

- [useViewport](../reference/api/useViewport.md)
- [setViewport](../reference/api/setViewport.md)
