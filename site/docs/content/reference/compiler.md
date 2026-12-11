---
title: Compiler and bundler
description: Transform TSX and bundle a native or web app from code.
group: Reference
order: 3
---

# Compiler and bundler

The compiler package exports the TSX transform and the esbuild bundler that the
CLI uses. Both are usable from a build script.

## compileTsx

`compileTsx(source, fileName?)` returns the transformed module and any
diagnostics. It does not bundle or resolve imports.

```ts
import { compileTsx } from '@devansharora18/tardis-ts/compiler'

const result = compileTsx('const view = <p>Hello</p>', 'view.tsx')
console.log(result.code)
console.log(result.diagnostics)
```

## bundleApp

`bundleApp(options)` writes one bundle and, for web, an `index.html` shell next to
it. The entry should import `@devansharora18/tardis-ts/web` for its side effect so
the browser host starts.

```ts
import { bundleApp } from '@devansharora18/tardis-ts/compiler'

async function build() {
  const result = await bundleApp({
    entry: 'app.tsx',
    outfile: 'dist/web/app.js',
    target: 'web',
    minify: true,
    title: 'Demo',
  })
  console.log(result.bytes, result.shell)
}

void build()
```

| Option | Type | Default | Meaning |
|---|---|---|---|
| `entry` | `string` | required | TSX entry file. |
| `outfile` | `string` | required | Bundle path. Parent directories are created. |
| `target` | `"native" \| "web"` | `"native"` | Output platform. |
| `minify` | `boolean` | `false` | Minify the bundle. |
| `sourcemap` | `boolean` | `false` | Emit an inline source map. |
| `runtime` | `string` | resolved | Scene runtime module for native. |
| `webRuntime` | `string` | resolved | Web runtime module. |
| `title` | `string` | `"Tardis TS app"` | Web shell title. |
| `css` | `string` | none | Stylesheet linked from the web shell. |

`BundleResult` has `outfile`, `bytes`, and `shell` for web builds.

## CLI flags

```sh
tardis-ts build app.tsx --target web --out dist/web/app.js --minify \
  --title "Demo" --css site.css
```

| Flag | Meaning |
|---|---|
| `--target <target>` | `native` or `web`, default `native`. |
| `--out <path>` | Bundle path. |
| `--minify` | Minify the bundle. |
| `--title <text>` | Web shell title. |
| `--css <path>` | Stylesheet linked from the web shell. |
| `--pages <dir>` | Build every `<dir>/<route>/main.tsx` as a route. |

## Limits

- One entry per bundle. Code splitting is not implemented.
- Native output is a single IIFE for QuickJS.
- The web shell is generated; pass `--pages` when you need several routes.

## See also

- [bundleApp](api/bundleApp.md)
- [CLI reference](cli.md)
