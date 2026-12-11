---
title: wordRangeAt
description: Return the start and end of the word around an offset.
group: API: scene
order: 10
---

# wordRangeAt

Return the start and end of the word around an offset.

## Signature

```ts
function wordRangeAt(text: string, offset: number): [number, number]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `text` | `string` | — | Plain text. |
| `offset` | `number` | — | UTF-16 caret offset. |

## Returns

`[number, number]`

## Example

```ts
import { wordRangeAt } from '@devansharora18/tardis-ts/scene'

const [from, to] = wordRangeAt("Hello world", 8)
console.log(from, to)
```

## Behaviour

Equivalent to `[wordStart(text, offset), wordEnd(text, offset)]`. Use it for
double-click selection and word-wise delete.

## See also

- [wordStart](wordStart.md)
- [wordEnd](wordEnd.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
