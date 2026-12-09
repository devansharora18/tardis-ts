---
title: watch
description: function exported from `@devansharora18/tardis-ts`.
group: Reference
order: 10
---

# watch

function exported from `@devansharora18/tardis-ts`.

## Signature

```ts
function watch<T>(source: () => T, cb: (next: T, prev: T) => void, opts?: { immediate?: boolean; }): () => void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `source` | `() => T` | — | — |
| `cb` | `(next: T` | — | — |
| `prev` | `T) => void` | — | — |
| `opts?` | `{ immediate?: boolean; }): (` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { watch } from '@devansharora18/tardis-ts'

// See the guide that uses watch.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
