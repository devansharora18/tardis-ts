---
title: Coming from Solid
description: Map Solid primitives onto Tardis TS signals, JSX, and hosts.
group: Guides
order: 11
---

# Coming from Solid

This page maps Solid primitives onto Tardis TS signals, JSX, and hosts.

## Point

The reactivity is close. The host model and the component lifetime are different.

## Mapping

| Solid | Tardis TS |
|---|---|
| `createSignal` | Same. Returns `[get, set]`. |
| `createMemo` | `createMemo` or `useMemo`. |
| `createEffect` | `createEffect` or `useEffect`. |
| `batch` | Same. |
| `onCleanup` | Same. |
| `onMount` | `useEffect(fn)`. |
| `<Show when={x}>` | `{x() ? <A /> : <B />}` |
| `<For each={items()}>` | `{items().map(...)}` |
| `<Index>` | `{items().map(...)}` |
| Stores | Signals of objects or arrays. |
| `props.name` | A getter. Read it lazily. |
| `splitProps` | Read props at use sites. |
| `children()` | Pass children; do not rely on a helper. |
| `render` | Same call. |
| `hydrate` | `hydrate` does a verified remount. |

## Compiled patterns

```tsx
// fragment
import { createSignal, createMemo } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
const double = createMemo(() => count() * 2)
```

```tsx
// fragment
return <div>{count() > 0 ? <p>{double()}</p> : <p>Zero</p>}</div>
```

## Differences to remember

- Components run once in both models. Tardis TS does not compile JSX to fine-grained DOM updates.
- Tardis TS patches a retained scene tree. The host applies JSON ops.
- Native is a Rust renderer, not a webview.
- Dynamic arrays rebuild. Solid keyed arrays are finer-grained.
- There is no `createStore` or `produce`; use immutable updates.

## See also

- [Reactivity](../concepts/reactivity.md)
- [Rendering](../concepts/rendering.md)
- [Coming from React](coming-from-react.md)
