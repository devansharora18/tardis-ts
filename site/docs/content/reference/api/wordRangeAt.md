---
title: wordRangeAt
description: Word at a collapsed caret, or an empty range on whitespace.
group: Reference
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

The return type is shown in the signature.

## Example

```ts
// fragment
import { wordRangeAt } from '@devansharora18/tardis-ts'

// See the guide that uses wordRangeAt.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts`.
