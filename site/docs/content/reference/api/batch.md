---
title: batch
description: Group signal writes so effects run once.
group: API: scene
order: 10
---

# batch

Group signal writes so effects run once.

## Signature

```ts
function batch(fn: () => void): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => void` | — | — |

## Returns

`void`

## Example

```ts
import { batch, createSignal } from '@devansharora18/tardis-ts/scene'

const [a, setA] = createSignal(0)
const [b, setB] = createSignal(0)
batch(() => { setA(1); setB(2) })
```

## Behaviour

Effects flush once when the outermost batch ends.

## Mistakes

Wrong: call `flushNow()` inside a batch. Right: let the batch flush.

## See also

- [Reactivity](../../concepts/reactivity.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
