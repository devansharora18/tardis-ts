---
title: compileTsx
description: Transform TSX into scene calls without bundling.
group: API: compiler
order: 10
---

# compileTsx

Transform TSX into scene calls without bundling.

## Signature

```ts
function compileTsx(source: string, fileName?: string): TsxCompileResult
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `source` | `string` | — | — |
| `fileName`? | `string` | `'app.tsx'` | — |

## Returns

`TsxCompileResult`

## Example

```ts
import { compileTsx } from '@devansharora18/tardis-ts/compiler'

const result = compileTsx("const x = <p>Hi</p>")
console.log(result.code, result.diagnostics)
```

## Behaviour

Runs a TypeScript before transformer. JSX becomes `_tjsx`; expression children become `_tdynamic`. It does not resolve modules.

## Mistakes

Wrong: use it as a bundler. Right: use `bundleApp` for a runnable bundle.

## See also

- [Rendering](../../concepts/rendering.md)

Source: `src/compiler/tsx.ts`. Package: `@devansharora18/tardis-ts/compiler`.
