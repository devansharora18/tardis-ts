---
title: writeClipboard
description: Copy plain text to the clipboard and the in-memory fallback.
group: API: scene
order: 10
---

# writeClipboard

Copy plain text to the clipboard and the in-memory fallback.

## Signature

```ts
function writeClipboard(text: string): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `text` | `string` | — | — |

## Returns

`void`

## Example

```ts
import { readClipboard, writeClipboard } from '@devansharora18/tardis-ts/scene'

writeClipboard("hello")
console.log(readClipboard())
```

## Behaviour

Stores the text in memory, calls the native hook, then `navigator.clipboard.writeText`. A denied permission is ignored. See the [clipboard guide](../../guides/clipboard.md).

## See also

- [readClipboard](readClipboard.md)

Source: `src/scene/clipboard.ts`. Package: `@devansharora18/tardis-ts/scene`.
