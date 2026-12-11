---
title: deleteRange
description: Remove a UTF-16 range and merge the neighbors.
group: API: scene
order: 10
---

# deleteRange

Remove a UTF-16 range and merge the neighbors.

## Signature

```ts
function deleteRange(runs: readonly RichRun[], start: number, end: number): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Source runs. |
| `start` | `number` | — | First removed offset. |
| `end` | `number` | — | Offset after the last removed character. |

## Returns

`RichRun[]`

## Example

```ts
import { deleteRange, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const next = deleteRange(runs, 5, 11)
console.log(next)
```

## Behaviour

Keeps the runs before `start` and after `end`, then merges adjacent runs with
equal styles. An empty or reversed range returns a copy of the input.

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
