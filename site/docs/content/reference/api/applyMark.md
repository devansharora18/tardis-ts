---
title: applyMark
description: Apply bold, italic, or another run style to one UTF-16 range.
group: API: scene
order: 10
---

# applyMark

Apply bold, italic, or another run style to one UTF-16 range.

## Signature

```ts
function applyMark(runs: readonly RichRun[], start: number, end: number, patch: Partial<RichRun>): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Current runs. |
| `start` | `number` | — | UTF-16 offset of the first character. |
| `end` | `number` | — | UTF-16 offset after the last character. |
| `patch` | `Partial<RichRun>` | — | Style fields to set on the range. |

## Returns

`RichRun[]`

## Example

```tsx
import { applyMark, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const bold = applyMark(runs, 0, 5, { bold: true })
```

## Behaviour

The range splits runs at `start` and `end`, sets the patch fields, and merges adjacent runs with equal styles. Offsets count UTF-16 code units, the same unit the caret uses.

## See also

- [Rich text recipe](../../recipes/rich-note.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
