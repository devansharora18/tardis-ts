---
title: dynamic
description: Create a reactive region that re-evaluates a function.
group: Reference
order: 10
---

# dynamic

Create a reactive region that re-evaluates a function.

## Signature

```ts
function dynamic(fn: () => unknown): DynamicValue
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => unknown` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { dynamic } from '@devansharora18/tardis-ts'

// See the guide that uses dynamic.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/jsx.ts`. Package: `@devansharora18/tardis-ts`.
