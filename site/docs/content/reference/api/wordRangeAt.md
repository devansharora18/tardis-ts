---
title: wordRangeAt
description: Word at a collapsed caret, or an empty range on whitespace.
group: API: scene
order: 10
---

# wordRangeAt

Word at a collapsed caret, or an empty range on whitespace.

## Signature

```ts
function wordRangeAt(text: string, offset: number): [number, number]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `text` | `string` | — | — |
| `offset` | `number` | — | — |

## Returns

`[number, number]`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts/scene`.
