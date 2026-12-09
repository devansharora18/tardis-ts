---
title: useCallback
description: Stable callback; components run once, so this is the function itself.
group: Reference
order: 10
---

# useCallback

Stable callback; components run once, so this is the function itself.

## Signature

```ts
function useCallback<T extends (...args: never[]) => unknown>(callback: T, _deps?: readonly unknown[]): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `...args` | `never[]) => unknown>(callback: T` | — | — |
| `_deps?` | `readonly unknown[]` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { useCallback } from '@devansharora18/tardis-ts'

// See the guide that uses useCallback.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts`.
