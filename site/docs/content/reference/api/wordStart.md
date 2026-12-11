---
title: wordStart
description: Find the start of the word before an offset.
group: API: scene
order: 10
---

# wordStart

Find the start of the word before an offset.

## Signature

```ts
function wordStart(text: string, offset: number): number
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `text` | `string` | — | Plain text. |
| `offset` | `number` | — | UTF-16 caret offset. |

## Returns

`number`

## Example

```ts
import { wordStart } from '@devansharora18/tardis-ts/scene'

const start = wordStart("Hello world", 8)
console.log(start)
```

## Behaviour

Skips trailing non-word characters, then walks back over the word. The offset is
clamped to the text. A caret at offset 0 returns 0.

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
