---
title: useRef
description: Hold a mutable value across updates without tracking it.
group: API: scene
order: 10
---

# useRef

Hold a mutable value across updates without tracking it.

## Signature

```ts
function useRef<T>(initial: T): { current: T; }
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `initial` | `T` | — | — |

## Returns

`{ current: T; }`

## Example

```tsx
import { render, useRef } from '@devansharora18/tardis-ts/scene'

function App() {
  const clicks = useRef(0)
  return (
    <button onClick={() => { clicks.current += 1 }}>Clicked {clicks.current}</button>
  )
}

render(<App />)
```

## Behaviour

Returns `{ current }`. Mutating `current` does not update the scene; pair it with a signal when the view must change.

## See also

- [useState](useState.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
