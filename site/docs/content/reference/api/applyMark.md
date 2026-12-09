---
title: applyMark
description: Apply a mark to a selected range; text outside it keeps its style.
group: Reference
order: 10
---

# applyMark

Apply a mark to a selected range; text outside it keeps its style.

## Signature

```ts
function applyMark(runs: readonly RichRun[], start: number, end: number, patch: Partial<RichRun>): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | — |
| `start` | `number` | — | — |
| `end` | `number` | — | — |
| `patch` | `Partial<RichRun>` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { applyMark } from '@devansharora18/tardis-ts'

// See the guide that uses applyMark.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts`.
