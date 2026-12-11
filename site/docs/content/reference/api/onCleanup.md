---
title: onCleanup
description: Register a cleanup function for the current owner.
group: API: scene
order: 10
---

# onCleanup

Register a cleanup function for the current owner.

## Signature

```ts
function onCleanup(fn: () => void): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => void` | — | — |

## Returns

`void`

## Example

```ts
import { createRoot, onCleanup } from '@devansharora18/tardis-ts/scene'

const dispose = createRoot((dispose) => {
  onCleanup(() => console.log("cleaned"))
  return dispose
})
dispose()
```

## Behaviour

Cleanups run when the owner is disposed. Dynamic regions and components own their effects.

## Mistakes

Wrong: register cleanup after the owner is gone. Right: call `onCleanup` during setup.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
