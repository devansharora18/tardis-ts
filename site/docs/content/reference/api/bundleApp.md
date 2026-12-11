---
title: bundleApp
description: Bundle a TSX entry for native or web.
group: API: compiler
order: 10
---

# bundleApp

Bundle a TSX entry for native or web.

## Signature

```ts
function bundleApp(options: BundleOptions): Promise<BundleResult>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `options` | `BundleOptions` | — | — |

## Returns

`Promise<BundleResult>`

## Example

```ts
import { bundleApp } from '@devansharora18/tardis-ts/compiler'

await bundleApp({ entry: "app.tsx", outfile: "dist/app.js", target: "web" })
```

## Behaviour

Uses esbuild and the TSX plugin. Web builds also write an `index.html` shell and return its path.
`runtime` and `webRuntime` override the default scene and web entries.

## Mistakes

Wrong: expect type checking. Right: run `tsc` separately.

## See also

- [Testing apps](../../guides/testing-apps.md)

Source: `src/compiler/bundle.ts`. Package: `@devansharora18/tardis-ts/compiler`.
