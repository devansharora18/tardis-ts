---
title: Native app with screenshot test
description: Build one app for native and capture a PNG.
group: Recipes
order: 15
---

# Native app with screenshot test

Build one app for native and capture a PNG.

## Goal

Build one app for native and capture a PNG.

## Final code

Complete files from `examples/docs/recipes/native/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [clicks, setClicks] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12, width: 360 }}>
      <h1>Native check</h1>
      <p>Clicks: {clicks}</p>
      <button style={{ width: 160 }} onClick={() => setClicks(clicks + 1)}>Click</button>
    </main>
  )
}

render(<App />)
```

[Native screenshot](./native.png)

## Walkthrough

Build the native bundle and run `tardis-ts screenshot`. The PNG is the source of truth for the native view.

## Variations

Add `--dump scene.json` and assert on text.

## Limits

macOS and Windows GUI smoke are host checks.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
