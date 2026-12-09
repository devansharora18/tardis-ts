---
title: useMemo
description: Cache a derived value and recompute it when a tracked getter changes.
group: Reference
order: 10
---

# useMemo

Cache a derived value and recompute it when a tracked getter changes.

## Signature

```ts
function useMemo<T>(factory: () => T, _deps?: readonly unknown[]): StateValue<T>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `factory` | `() => T` | — | — |
| `_deps?` | `readonly unknown[]` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { useMemo } from '@devansharora18/tardis-ts'

// See the guide that uses useMemo.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts`.
