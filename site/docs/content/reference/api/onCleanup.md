---
title: onCleanup
description: Register a cleanup function for the current owner.
group: Reference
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

The return type is shown in the signature.

## Example

```ts
// fragment
import { onCleanup } from '@devansharora18/tardis-ts'

// See the guide that uses onCleanup.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
