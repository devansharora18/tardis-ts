---
title: CLI
description: Every command, flag, default, and entry rule.
group: Reference
order: 3
---

# CLI

This page lists every command, flag, default, and entry rule.

Binary: `tardis-ts`. Package: `@devansharora18/tardis-ts`.
In this repository, use `node dist/bin/tardis-ts.js` in place of `tardis-ts`.

## create-tardis-app

`npx create-tardis-app my-app` runs the npm initializer. It installs the alpha
Tardis package and forwards every `create` flag.

```sh
npx create-tardis-app my-app --template form --platform both --yes
```

The initializer is published under `latest`. The Tardis package it installs is
published under `alpha`.

## Entry resolution

When `[entry]` is omitted, the CLI checks `app.tsx`, `src/app.tsx`, `index.tsx`, `src/index.tsx`.
It throws `No app entry found` if none exist.

## create

`tardis-ts create [dir]` creates an app. Default directory: `tardis-app`.

| Flag | Values | Default |
|---|---|---|
| `--platform` | `native`, `web`, `both` | prompt; `both` with `--yes` |
| `--styling` | `default`, `tailwind` | prompt; `default` with `--yes` |
| `--template` | `counter`, `form`, `sheet` | prompt; `counter` with `--yes` |
| `--pm` | `npm`, `pnpm`, `yarn`, `bun` | detected or `npm` |
| `--install` | boolean | prompt; false with `--yes` |
| `--git` | boolean | prompt; false with `--yes` |
| `--yes` | boolean | interactive prompts |
| `--force` | boolean | refuse a non-empty directory |

Tailwind is web-only. The scaffolder falls back to `default` for native.

## init

`tardis-ts init [dir]` creates a starter in the current directory.
It accepts the same flags as `create`.

## build

`tardis-ts build [entry]` bundles an app.

| Flag | Values | Default |
|---|---|---|
| `--target` | `native`, `web` | `native` |
| `--out` | path | `dist/app.js` or `dist/web/app.js` |
| `--minify` | boolean | false |
| `--css` | path | none |
| `--title` | text | `Tardis TS app` |
| `--pages` | directory | none |

`--pages <dir>` builds every `<dir>/<route>/main.tsx` to `<out>/<route>/`.
`--css` links a stylesheet from the generated web shell.

## run

`tardis-ts run [entry]` builds and opens a native window.

| Flag | Values | Default |
|---|---|---|
| `--width` | positive number | app config or 800 |
| `--height` | positive number | app config or 600 |
| `--scale` | number | platform scale |
| `--backend` | `softbuffer`, `wgpu` | `softbuffer` |
| `--webview` | boolean | native renderer |
| `--native` | boolean | native renderer |
| `--port` | positive number | 4174 |

`--webview` and `--native` are opposites. The last one wins.

## screenshot

`tardis-ts screenshot [entry]` renders one native frame headlessly.

| Flag | Values | Default |
|---|---|---|
| `-o`, `--out` | path | `screenshot.png` |
| `--dump` | path | none |
| `--width` | positive number | 800 |
| `--height` | positive number | 600 |
| `--scale` | number | platform scale |

`--dump` writes the laid-out scene as JSON. Use it in tests.

## dev

`tardis-ts dev [entry]` builds and restarts or reloads.

| Flag | Values | Default |
|---|---|---|
| `--target` | `native`, `web` | `native` |
| `--width`, `--height` | positive number | app config |
| `--port` | positive number | 4174 |
| `--webview` | boolean | native renderer |
| `--native` | boolean | native renderer |

There is no HMR. Native restarts. Web reloads the page.

## preview

`tardis-ts preview` serves a built web app.

| Flag | Values | Default |
|---|---|---|
| `--dir` | path | `dist/web` |
| `--port` | positive number | 4173 |

It requires `index.html` in the directory.

## Exit codes

`0` on success. `1` on a thrown error or a failed native process.

## See also

- [Install](../start/install.md)
- [Native builds](../guides/native-builds.md)
- [Errors](errors.md)
