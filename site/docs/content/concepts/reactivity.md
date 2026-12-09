---
title: Reactivity
description: Use signals, memos, effects, batches, and owners correctly.
group: Concepts
order: 2
---

# Reactivity

This page shows how signals, memos, effects, batches, and owners work.

## Point

A signal is a value that knows which nodes and computations read it.
A write marks dependents dirty and queues effects. Effects flush once per batch.

## Signals

```tsx
// fragment
import { createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
setCount(1)
setCount((n) => n + 1)
```

`createSignal` returns a getter and a setter. The getter tracks the current observer.

## Hooks

`useState` wraps a signal and returns `[value, set]`.
The value is callable and coerces to the current value.
JSX unwraps it.

```tsx
// fragment
const [count, setCount] = useState(0)
setCount(count + 1)
```

## Memos

`useMemo` and `createMemo` compute a value lazily and cache it until a dependency changes.

```tsx
// fragment
const double = useMemo(() => count * 2, [count])
```

## Effects

`useEffect` runs after mount. With `deps`, it reads those getters and re-runs when one changes.

```tsx
// fragment
useEffect(() => {
  console.log(count())
  return () => console.log("cleanup")
}, [count])
```

`createEffect` is the lower-level form. It tracks every signal read in the function.

## Batch

`batch` groups writes so effects run once.

```ts
// fragment
batch(() => {
  setCount(1)
  setName("Ada")
})
```

## Owners and cleanup

Components and dynamic regions create owners. `onCleanup` registers a function for the current owner.
When the region is replaced, its owner runs every cleanup.

```ts
// fragment
onCleanup(() => controller.abort())
```

## Rules

- Pass getters to `deps`, not values.
- Do not read a signal in a component body if the value must update. Put the read in JSX.
- Prefer `useMemo` for derived values; do not recompute in JSX if it is expensive.
- Use `untrack` when a read must not create a dependency.

## Common mistakes

Wrong: `useEffect(fn, [count()])` reads once.

Right: `useEffect(fn, [count])`.

Wrong: `const double = count * 2` in the component body.

Right: `const double = useMemo(() => count * 2, [count])`.

## See also

- [Mental model](mental-model.md)
- [Rendering](rendering.md)
- [API: createSignal](../reference/api/createSignal.md)
