---
title: runsText
description: Concatenate the text of every run, ignoring styles.
group: API: scene
order: 10
---

# runsText

Concatenate the text of every run, ignoring styles.

## Signature

```ts
function runsText(runs: readonly RichRun[]): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Runs to read. |

## Returns

`string`

## Example

```ts
import { runsText, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello " }, { text: "world", bold: true }]
const text = runsText(runs)
console.log(text)
```

## Behaviour

Joins `run.text` in order. Styles, caret, and anchor do not affect the result.

## See also

- [Rich text recipe](../../recipes/rich-note.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
