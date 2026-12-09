---
title: useEffect
description: Run a side effect after mount and re-run it when a dependency getter changes.
group: Reference
order: 10
---

# useEffect

Run a side effect after mount and re-run it when a dependency getter changes.

## Signature

```ts
function useEffect(effect: () => void | (() => void), deps?: readonly unknown[]): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `effect` | `() => void | (() => void)` | — | — |
| `deps?` | `readonly unknown[]` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { useEffect } from '@devansharora18/tardis-ts'

// See the guide that uses useEffect.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts`.
