---
title: createEffect
description: Run a reactive effect outside a component.
group: Reference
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
| `fn` | `() => void | (() => void)): (` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createEffect } from '@devansharora18/tardis-ts'

// See the guide that uses createEffect.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
