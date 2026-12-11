---
title: createMemo
description: Create a lazy derived signal outside a component.
group: API: scene
order: 10
---

# createMemo

Create a lazy derived signal outside a component.

## Signature

```ts
function createMemo<T>(fn: () => T): () => T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => T` | — | — |

## Returns

`() => T`

## Example

```ts
import { createMemo, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(1)
const double = createMemo(() => count() * 2)
console.log(double())
```

## Behaviour

The memo tracks reads and caches the value. It recomputes when a dependency changes.

## Mistakes

Wrong: call `double()` inside another memo without tracking. Right: read it normally; the dependency is tracked.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
