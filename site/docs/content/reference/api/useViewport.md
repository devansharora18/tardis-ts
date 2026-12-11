---
title: useViewport
description: Read the current viewport size.
group: API: scene
order: 10
---

# useViewport

Read the current viewport size.

## Signature

```ts
function useViewport(): { width: () => number; height: () => number; }
```

## Parameters

This function takes no parameters.

## Returns

`{ width: () => number; height: () => number; }`

## Example

```tsx
import { render, useViewport } from '@devansharora18/tardis-ts/scene'

function App() {
  const { width, height } = useViewport()
  return <h1>{width} x {height}</h1>
}

render(<App />)
```

## Behaviour

Returns two getters. The web host updates them on resize; native uses the window size or the preset. See the [viewport guide](../../guides/viewport.md).

## See also

- [setViewport](setViewport.md)

Source: `src/scene/viewport.ts`. Package: `@devansharora18/tardis-ts/scene`.
