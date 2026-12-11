---
title: insertText
description: Replace a UTF-16 range with new text and a style.
group: API: scene
order: 10
---

# insertText

Replace a UTF-16 range with new text and a style.

## Signature

```ts
function insertText(runs: readonly RichRun[], start: number, end: number, text: string, style?: Partial<RichRun>): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Source runs. |
| `start` | `number` | — | First replaced offset. |
| `end` | `number` | — | Offset after the last replaced character. |
| `text` | `string` | — | Text to insert. |
| `style`? | `Partial<RichRun>` | `{}` | Style for the inserted run. |

## Returns

`RichRun[]`

## Example

```ts
import { insertText, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const next = insertText(runs, 5, 5, ",")
console.log(next)
```

## Behaviour

Removes `[start, end)`, inserts one run with `style`, then merges adjacent runs
with equal styles. An empty `text` deletes the range.

## See also

- [deleteRange](deleteRange.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
