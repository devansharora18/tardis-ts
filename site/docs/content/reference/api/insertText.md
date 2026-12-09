---
title: insertText
description: function exported from `@devansharora18/tardis-ts`.
group: Reference
order: 10
---

# insertText

function exported from `@devansharora18/tardis-ts`.

## Signature

```ts
function insertText(runs: readonly RichRun[], start: number, end: number, text: string, style?: Partial<RichRun>): RichRun[]
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `runs` | `readonly RichRun[]` | — | — |
| `start` | `number` | — | — |
| `end` | `number` | — | — |
| `text` | `string` | — | — |
| `style?` | `Partial<RichRun>` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { insertText } from '@devansharora18/tardis-ts'

// See the guide that uses insertText.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/rich.ts`. Package: `@devansharora18/tardis-ts`.
