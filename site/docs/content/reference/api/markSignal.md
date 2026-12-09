---
title: markSignal
description: Mark a callable getter as a signal so host bindings can recognise it.
group: Reference
order: 10
---

# markSignal

Mark a callable getter as a signal so host bindings can recognise it.

## Signature

```ts
function markSignal<T extends object>(value: T): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `value` | `T` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { markSignal } from '@devansharora18/tardis-ts'

// See the guide that uses markSignal.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
