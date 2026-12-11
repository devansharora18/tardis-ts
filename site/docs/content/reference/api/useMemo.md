---
title: useMemo
description: Cache a derived value and recompute it when a tracked getter changes.
group: API: scene
order: 10
---

# useMemo

Cache a derived value and recompute it when a tracked getter changes.

## Signature

```ts
function useMemo<T>(factory: () => T, _deps?: readonly unknown[]): StateValue<T>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `factory` | `() => T` | — | — |
| `_deps` | `readonly unknown[] \| undefined` | — | — |

## Returns

`StateValue<T>`

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useMemo, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  const double = useMemo(() => count * 2, [count])
  return <button onClick={() => setCount(count + 1)}>{double}</button>
}

render(<App />)
```

## Behaviour

The factory runs lazily. Every signal read inside is tracked. Pass getters in `deps`, not values.

## Mistakes

Wrong: `useMemo(() => count * 2, [count()])`. Right: `[count]`.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
