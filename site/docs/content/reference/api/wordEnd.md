---
title: wordEnd
description: Find the end of the word at an offset.
group: API: scene
order: 10
---

# wordEnd

Find the end of the word at an offset.

## Signature

```ts
function wordEnd(text: string, offset: number): number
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
import { wordEnd } from '@devansharora18/tardis-ts/scene'

const end = wordEnd("Hello world", 0)
console.log(end)
```

## Behaviour

Skips non-word characters first, then walks forward over the word. The offset is
clamped to the text.

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
