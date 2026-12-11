---
title: pasteClipboard
description: Read the clipboard and hand the text to a callback.
group: API: scene
order: 10
---

# pasteClipboard

Read the clipboard and hand the text to a callback.

## Signature

```ts
function pasteClipboard(apply: (text: string) => void): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `apply` | `(text: string) => void` | — | — |

## Returns

`void`

## Example

```ts
import { pasteClipboard } from '@devansharora18/tardis-ts/scene'

pasteClipboard((text) => console.log(text))
```

## Behaviour

Uses the native hook, then `navigator.clipboard.readText`, then the memory buffer. The callback runs once per paste.

## See also

- [readClipboard](readClipboard.md)

Source: `src/scene/clipboard.ts`. Package: `@devansharora18/tardis-ts/scene`.
