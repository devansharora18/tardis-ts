# Desktop benchmark — Tardis vs Electron vs Tauri

`npm run bench:desktop` builds a browser bundle of the shared React app, packs a
Tardis build of it, and runs every available host three times. Each host captures
the same 1,000-row page to a PNG and exits.

## The app

`bench/desktop/app.mjs` is one React component: a header with a counter button
and an input, then 1,000 text rows. Every host renders that exact module.

- **Tardis (source)** imports the module directly. `bin/tardis.mjs` mounts it in
  `NativeWindow`; the native side runs Stylo/Taffy/Parley layout and Vello CPU
  paint. Node, the napi addon and winit are part of the measured process.
- **Tardis (packaged)** is `tardis-pack` output: Vite bundles the app, the runtime
  files and native addon are copied next to it, and a shell launcher runs the
  app with system Node. The tarball is **10.1 MB** (26 MB unpacked).
- **Electron 45.6.1** loads the Vite production bundle with React DOM in a
  1280×800 `BrowserWindow`, and calls `webContents.capturePage()`.
- **Tauri 2.13.0** embeds the same bundle at compile time and opens a 1280×800
  window through system **WebKitGTK 2.54.1**. The page calls a `ready` command;
  Rust takes a WebKitGTK snapshot of the visible view and writes it.

All run with `NODE_ENV=production`. Electron gets `--no-sandbox` and
`app.disableHardwareAcceleration()`. Tauri gets `GDK_BACKEND=x11`,
`WEBKIT_DISABLE_COMPOSITING_MODE=1` and `WEBKIT_DISABLE_DMABUF_RENDERER=1`.
This host is Xvfb with no usable GPU, and Tardis's window path is CPU-only, so
this compares CPU rendering on every side.

The **ready gate** is the same in spirit for all hosts: 1,000 `[data-row]`
nodes exist and two animation frames have passed. Tardis waits two 16 ms poll
ticks instead of calling `requestAnimationFrame`. Capture starts after the gate.

## Method

- 5 runs per host; the table reports the median.
- **Capture** is spawn to PNG mtime. **Exit** is spawn to process exit.
- Peak memory samples the whole process tree every 5 ms. `RSS` is the sum of
  `VmRSS`; `PSS` is the sum of `Pss` from `smaps_rollup`. Summed PSS does not
  double-count shared pages, so it is the fairer figure for multi-process hosts.
- Host: Linux, Xvfb `:65` at 1400×900, release builds, warm page cache. This is
  not a cold-boot measurement.
- Run-to-run spread on this host was about ±5% for Electron and Tauri and ±3%
  for Tardis. Differences smaller than that are noise.
- Tauri must be built once with `npm run bench:tauri:build`; without the binary
  the harness skips it. The packaged Tardis row needs `npm run bench:pack`.

## Result on this host (2026-12-06)

| Host | Processes | Capture | Exit | Peak RSS | Peak PSS | PNG |
|---|---:|---:|---:|---:|---:|---:|
| Tardis (source) | 1 | **379.8 ms** | **393.3 ms** | **121.2 MB** | **90.8 MB** | 303 KB |
| Tardis (packaged) | 1 | **394.8 ms** | **403.3 ms** | **121.8 MB** | **93.7 MB** | 303 KB |
| Tauri 2.13 / WebKitGTK 2.54 | 3 | **471.7 ms** | **480.8 ms** | **333.7 MB** | **123.0 MB** | 159 KB |
| Electron 45.6.1 | 6 | **755.8 ms** | **794.9 ms** | **614.4 MB** | **263.0 MB** | 191 KB |

Packaged Tardis reaches the capture in about **52%** of Electron's time and about
**84%** of Tauri's. Peak PSS is **94 MB** for Tardis, **123 MB** for Tauri and
**263 MB** for Electron. Source and packaged Tardis differ by 15 ms, inside the
observed run-to-run spread; packaging shows no clear startup penalty.

## Distribution size

These are build artifacts, not installers. They are not directly comparable
without the system dependency they assume.

| Host | Artifact | Size | External runtime |
|---|---|---|---|
| Tardis | `bench/desktop/pack.tar.gz` | **10.1 MB** (26 MB unpacked) | Node 20+ |
| Tauri | release binary | **11 MB** | WebKitGTK 4.1 |
| Electron | `node_modules/electron/dist` | **275 MB** | none (bundles Chromium) |

Tardis and Tauri land at nearly the same compressed footprint, but Tardis
depends on the user's Node installation while Tauri depends on the system
WebKitGTK. Electron carries its own browser engine and is about 25× larger.

## Losses and caveats

- **Compatibility is much narrower for Tardis.** It supports the HTML/CSS this
  app uses; it is not Chromium or WebKit. The input placeholder is not painted,
  default form controls differ, and a CSS-heavy app could fail outright.
- **The app is deliberately small.** 1,000 rows stress layout and paint, not
  video, canvas, WebGL, complex selectors, or a large JS framework graph.
- **All three are CPU-rendered here.** On a GPU desktop Electron and Tauri may
  composite faster. Tardis's window presentation still uses the CPU; its Vello
  GPU headless path works, the window path needs DRI3.
- **Tauri uses the system webview.** Its rendering, startup and memory depend on
  the installed WebKitGTK version, unlike Electron's bundled Chromium.
- **The packaging differs.** Tardis requires Node; Tauri requires WebKitGTK;
  Electron bundles Chromium. None of these rows is an installer.
- **RSS overcounts shared pages.** Tauri's summed RSS (334 MB) is much further
  from its PSS (123 MB) than Electron's. Use PSS for cross-host comparison.
- **Warm cache.** Run three is faster than a cold first launch after boot.
- **PNG size is not quality.** Different rasterizers encode different bytes; a
  smaller PNG does not mean a better frame.

## Still missing for M4

- Installers for all three: `.deb`/AppImage for Tardis, a Tauri bundle and an
  Electron builder target, then installer-to-installer size and cold start.
- A second, more demanding app before drawing broader conclusions.
- Re-run on a machine with a working GPU to show the accelerated paths.

The render benchmark (`BENCH-RENDER.md`) still shows the internal losses: the
1k-row scroll is 122 fps, but a full React update is 47.03 ms and RSS is
131.9 MB. Node alone is 51 MB, so the original 60 MB gate cannot be met with the
Node host.
