---
title: untrack
description: function exported from `@devansharora18/tardis-ts`.
group: Reference
order: 10
---

# untrack

function exported from `@devansharora18/tardis-ts`.

## Signature

```ts
function untrack<T>(fn: () => T): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => T` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { untrack } from '@devansharora18/tardis-ts'

// See the guide that uses untrack.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
