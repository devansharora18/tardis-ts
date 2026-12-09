---
title: Native builds
description: Build, run, and screenshot a native window with the Rust renderer.
group: Guides
order: 8
---

# Native builds

This page builds, runs, and screenshots a native window with the Rust renderer.

## Goal

Run the same TSX entry in a native window. Produce a PNG without opening a window.

## Commands

```sh
tardis-ts run app.tsx --width 1280 --height 800
tardis-ts build app.tsx
tardis-ts screenshot app.tsx -o shot.png --width 800 --height 600
tardis-ts screenshot app.tsx --dump scene.json
```

`run` builds the native bundle and opens a window. `build` writes `dist/app.js`.
`screenshot` renders one frame headlessly. `--dump` writes the laid-out scene as JSON.

## Window options

| Flag | Meaning | Default |
|---|---|---|
| `--width` | Window width | app config or 800 |
| `--height` | Window height | app config or 600 |
| `--scale` | Device pixel ratio | platform scale |
| `--backend` | `softbuffer` or `wgpu` | `softbuffer` |
| `--webview` | Use the desktop webview | native renderer |
| `--native` | Force the native renderer | — |
| `--port` | Webview server port | 4174 |

## App config

`tardis.json` in the app directory selects the desktop host and window size.

```json
{
  "desktop": "native",
  "width": 1280,
  "height": 800
}
```

Set `"desktop": "webview"` to use the system webview. `--webview` overrides the config at run time.

## Platform binary

The npm package uses optional platform packages. If one is missing, build from source:

```sh
cargo build --release --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml
```

## Limits

- Linux is verified here. macOS and Windows GUI smoke are host checks.
- The native renderer has no horizontal scroll, grid, z-index, transforms, shadows, or animations.
- wgpu presents CPU frames. It does not rasterize text or geometry on the GPU.
- Mobile is deferred.

## See also

- [Hosts](../concepts/hosts.md)
- [Testing apps](testing-apps.md)
- [Packaging](https://github.com/devansharora18/tardis-ts/blob/main/docs/PACKAGING.md)
