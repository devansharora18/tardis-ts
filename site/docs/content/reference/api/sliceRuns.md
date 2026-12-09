---
title: sliceRuns
description: Slice a run list at UTF-16 offsets and keep the run styles.
group: Reference
order: 10
---

# sliceRuns

Slice a run list at UTF-16 offsets and keep the run styles.

## Signature

```ts
function sliceRuns(runs: readonly RichRun[], start: number, end: number): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | — |
| `start` | `number` | — | — |
| `end` | `number` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { sliceRuns } from '@devansharora18/tardis-ts'

// See the guide that uses sliceRuns.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts`.
