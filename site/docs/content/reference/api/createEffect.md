---
title: createEffect
description: Run a reactive effect outside a component.
group: API: scene
order: 10
---

# createEffect

Run a reactive effect outside a component.

## Signature

```ts
function createEffect(fn: () => void | (() => void)): () => void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => void \| (() => void)` | — | — |

## Returns

`() => void`

## Example

```ts
import { createEffect, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
createEffect(() => console.log(count()))
setCount(1)
```

## Behaviour

The effect runs once, tracks reads, and re-runs when a dependency changes. Return a function for cleanup.

## Mistakes

Wrong: expect an effect to run before mount. Right: effects run after the owner is created.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
