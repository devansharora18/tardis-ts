---
title: readClipboard
description: Read plain text from the clipboard or the in-memory fallback.
group: API: scene
order: 10
---

# readClipboard

Read plain text from the clipboard or the in-memory fallback.

## Signature

```ts
function readClipboard(): string
```

## Parameters

This function takes no parameters.

## Returns

`string`

## Example

```ts
import { readClipboard, writeClipboard } from '@devansharora18/tardis-ts/scene'

writeClipboard("hello")
const text = readClipboard()
console.log(text)
```

## Behaviour

Asks the native host hook first, then returns the memory buffer. It does not read the browser clipboard directly. See the [clipboard guide](../../guides/clipboard.md).

## See also

- [writeClipboard](writeClipboard.md)

Source: `src/scene/clipboard.ts`. Package: `@devansharora18/tardis-ts/scene`.
