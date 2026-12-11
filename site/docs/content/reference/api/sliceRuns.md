---
title: sliceRuns
description: Copy the runs between two UTF-16 offsets.
group: API: scene
order: 10
---

# sliceRuns

Copy the runs between two UTF-16 offsets.

## Signature

```ts
function sliceRuns(runs: readonly RichRun[], start: number, end: number): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Source runs. |
| `start` | `number` | — | First offset to keep. |
| `end` | `number` | — | Offset after the last character to keep. |

## Returns

`RichRun[]`

## Example

```ts
import { sliceRuns, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const part = sliceRuns(runs, 0, 5)
console.log(part)
```

## Behaviour

Offsets are UTF-16 code units. The range is clamped to the text, runs split at
the edges, and empty pieces are dropped.

## See also

- [applyMark](applyMark.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
