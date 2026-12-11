---
title: styleAt
description: Read the style at one caret offset.
group: API: scene
order: 10
---

# styleAt

Read the style at one caret offset.

## Signature

```ts
function styleAt(runs: readonly RichRun[], offset: number): Partial<RichRun>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | Source runs. |
| `offset` | `number` | — | UTF-16 caret offset. |

## Returns

`Partial<RichRun>`

## Example

```ts
import { styleAt, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello", bold: true }]
const style = styleAt(runs, 5)
console.log(style.bold)
```

## Behaviour

At a boundary the previous run wins, so typing continues the style before the
caret. The returned object has no `text` field.

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
