---
title: Boundary
description: Catch render and effect errors and show a fallback.
group: Components
order: 28
---

# Boundary

This page catches render and effect errors and shows a fallback.

## Signature

```ts
Boundary(props: BoundaryProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `content` | `() => SceneNode \| null` | — | Renders the protected subtree. Errors thrown here are caught. |
| `fallback`? | `((error: Error, reset: () => void) => SceneNode)` | — | Renders the error state. Receives the error and a reset callback. |
| `onError`? | `((error: Error) => void)` | — | Called when the boundary catches an error. |
| `onReset`? | `(() => void)` | — | Called after `reset` clears the error. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { Boundary, render } from '@devansharora18/tardis-ts/scene'

function Risky(): never {
  throw new Error("Boom")
}

function App() {
  return (
    <main style={{ padding: 32 }}>
      <Boundary
        content={() => <Risky />}
        fallback={(error, reset) => (
          <div style={{ gap: 8 }}>
            <p>{error.message}</p>
            <button onClick={reset}>Retry</button>
          </div>
        )}
      />
    </main>
  )
}

render(<App />)
```

## Behaviour

The boundary catches render errors and effect errors created inside its content.
Reset clears the error and remounts the content with a new nonce.

## Native vs web

The boundary is host-independent. Native core panics still keep the last frame; they are not caught here.

## Mistakes

Wrong: wrap each button in a boundary. Right: wrap a screen or an experimental subtree.

## See also

- [Errors](../errors.md)
