---
title: createRoot
description: Create an owner scope and a dispose function.
group: API: scene
order: 10
---

# createRoot

Create an owner scope and a dispose function.

## Signature

```ts
function createRoot<T>(fn: (dispose: RootDispose) => T): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `(dispose: RootDispose) => T` | — | — |

## Returns

`T`

## Example

```ts
import { createEffect, createRoot, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
const dispose = createRoot((dispose) => {
  createEffect(() => console.log(count()))
  return dispose
})
setCount(1)
dispose()
```

## Behaviour

Effects created inside the callback belong to the root. Calling `dispose` runs their cleanups in reverse order. `render` uses one root per app.

## See also

- [createOwner](createOwner.md)
- [onCleanup](onCleanup.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
