---
title: useEffect
description: Run a side effect after mount and re-run it when a dependency getter changes.
group: API: scene
order: 10
---

# useEffect

Run a side effect after mount and re-run it when a dependency getter changes.

## Signature

```ts
function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `effect` | `() => void \| (() => void)` | — | — |
| `deps` | `readonly unknown[] \| undefined` | — | — |

## Returns

`void`

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useEffect, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  useEffect(() => {
    document.title = `Count: ${count()}`
    return () => { document.title = "Tardis" }
  }, [count])
  return <button onClick={() => setCount(count + 1)}>Increment</button>
}

render(<App />)
```

## Behaviour

The returned function is cleanup. With no `deps`, the effect runs once and tracks all reads. With `deps`, only those getters are tracked.

## Mistakes

Wrong: `useEffect(fn, [count()])`. Right: `useEffect(fn, [count])`.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
