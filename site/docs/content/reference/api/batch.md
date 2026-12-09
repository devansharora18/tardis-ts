---
title: batch
description: Group signal writes so effects run once.
group: Reference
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

The return type is shown in the signature.

## Example

```ts
// fragment
import { batch } from '@devansharora18/tardis-ts'

// See the guide that uses batch.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
