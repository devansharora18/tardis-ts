---
title: cleanJsxText
description: Normalize JSX text the way the compiler does.
group: API: compiler
order: 10
---

# cleanJsxText

Normalize JSX text the way the compiler does.

## Signature

```ts
function cleanJsxText(raw: string): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `raw` | `string` | — | — |

## Returns

`string`

## Example

```ts
import { cleanJsxText } from '@devansharora18/tardis-ts/compiler'

const text = cleanJsxText("\n  Hello\n  world\n")
console.log(text)
```

## Behaviour

Collapses runs of spaces and newlines to one space, drops a leading and trailing newline space, and returns an empty string for whitespace-only input.

## See also

- [Compiler and bundler](../../reference/compiler.md)

Source: `src/compiler/tsx.ts`. Package: `@devansharora18/tardis-ts/compiler`.
