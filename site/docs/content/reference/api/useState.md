---
title: useState
description: Store component state in a signal and return a callable value plus a setter.
group: Reference
order: 10
---

# useState

Store component state in a signal and return a callable value plus a setter.

## Signature

```ts
function useState<T>(initial: T | (() => T)): [StateValue<T>, Setter<T>]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `initial` | `T | (() => T)` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { useState } from '@devansharora18/tardis-ts'

// See the guide that uses useState.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts`.
