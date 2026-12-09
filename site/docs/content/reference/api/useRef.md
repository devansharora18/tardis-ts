---
title: useRef
description: Mutable box that survives updates without triggering a render.
group: Reference
order: 10
---

# useRef

Mutable box that survives updates without triggering a render.

## Signature

```ts
function useRef<T>(initial: T): { current: T; }
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `initial` | `T` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { useRef } from '@devansharora18/tardis-ts'

// See the guide that uses useRef.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts`.
