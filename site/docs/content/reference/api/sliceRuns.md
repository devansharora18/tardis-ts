---
title: sliceRuns
description: Slice a run list at UTF-16 offsets and keep the run styles.
group: API: scene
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

`RichRun[]`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
