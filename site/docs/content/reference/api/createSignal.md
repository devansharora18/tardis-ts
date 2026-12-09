---
title: createSignal
description: Create a signal outside a component.
group: Reference
order: 10
---

# createSignal

Create a signal outside a component.

## Signature

```ts
function createSignal<T>(initial: T): [() => T, Setter<T>]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `initial` | `T): [(` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createSignal } from '@devansharora18/tardis-ts'

// See the guide that uses createSignal.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
