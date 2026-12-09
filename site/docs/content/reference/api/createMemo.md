---
title: createMemo
description: Create a lazy derived signal outside a component.
group: Reference
order: 10
---

# createMemo

Create a lazy derived signal outside a component.

## Signature

```ts
function createMemo<T>(fn: () => T): () => T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => T): (` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createMemo } from '@devansharora18/tardis-ts'

// See the guide that uses createMemo.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts`.
