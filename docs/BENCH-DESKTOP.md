# Desktop benchmark — Tardis vs Electron vs Tauri

`npm run bench:desktop` builds a browser bundle of the shared React app, packs a
Tardis build of it, and runs every available host five times. Each host captures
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
- **Tardis (AppImage)** wraps that directory in a single-file portable executable
  using `appimagetool`. It still runs on system Node; FUSE mounts the image.
  The AppImage is **10.2 MB**.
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
  the harness skips it. The packaged rows need `npm run bench:pack` and
  `npm run bench:appimage` (with `appimagetool` on `PATH`).

## Result on this host (2026-12-06)

| Host | Processes | Capture | Exit | Peak RSS | Peak PSS | PNG |
|---|---:|---:|---:|---:|---:|---:|
| Tardis (source) | 1 | **376.8 ms** | **386.8 ms** | **122.7 MB** | **92.1 MB** | 303 KB |
| Tardis (packaged dist) | 1 | **373.8 ms** | **380.8 ms** | **121.6 MB** | **89.5 MB** | 303 KB |
| Tardis (AppImage) | 1 | **456.8 ms** | **465.2 ms** | **118.7 MB** | **88.1 MB** | 303 KB |
| Tauri 2.13 / WebKitGTK 2.54 | 3 | **460.7 ms** | **473.3 ms** | **333.3 MB** | **122.5 MB** | 159 KB |
| Electron 45.6.1 | 6 | **774.7 ms** | **812.7 ms** | **613.4 MB** | **265.4 MB** | 191 KB |

The unpacked Tardis app is the fastest at **374 ms**. Wrapping it in an AppImage
adds about **83 ms** (22%) for the FUSE mount, which puts it essentially level
with Tauri at **457 ms vs 461 ms**. Electron is **1.7×** slower than Tauri or the
AppImage and **3×** heavier than Tardis on PSS.

## Distribution size

These are build artifacts, not system installers. They are not directly
comparable without the system dependency they assume.

| Host | Artifact | Size | External runtime |
|---|---|---|---|
| Tardis | `bench/desktop/pack.tar.gz` | **10.1 MB** (26 MB unpacked) | Node 20+ |
| Tardis | `bench/desktop/tardis-bench.AppImage` | **10.2 MB** | Node 20+, FUSE |
| Tauri | release binary | **11 MB** | WebKitGTK 4.1 |
| Electron | `node_modules/electron/dist` | **275 MB** | none (bundles Chromium) |

Tardis and Tauri land at nearly the same footprint. Tardis depends on the user's
Node, Tauri on system WebKitGTK, and Electron carries its own browser engine and
is about 25× larger.

## Cold artifact test

`BENCH_COLD=1` evicts each host's app files with `posix_fadvise(DONTNEED)` before
every run. This is **not** a full cold boot: the kernel, Node, X11 and system
libraries stay warm. It isolates how much the app's own files cost.

| Host | Warm | Cold app files | Delta |
|---|---:|---:|---:|
| Tardis (source) | 376.8 ms | 426.2 ms | +49.4 ms |
| Tardis (packaged dist) | 373.8 ms | 395.2 ms | +21.4 ms |
| Tardis (AppImage) | 456.8 ms | 478.2 ms | +21.4 ms |
| Tauri | 460.7 ms | 500.2 ms | +39.5 ms |
| Electron | 774.7 ms | 922.2 ms | +147.5 ms |

Cold figures are 3-run medians; warm figures are 5-run medians. The cold medians
varied by roughly ±5–10%, so treat the deltas as directional. A true cold boot
needs `drop_caches` or a reboot, and this host does not grant either. AppImage is
still within 22 ms of Tauri after eviction; its mount overhead dominates the
change, not the file reads.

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
- **AppImage needs FUSE.** Without it the fallback is
  `--appimage-extract-and-run`, which is slower and not measured here. An
  AppImage is a portable executable, not a system package: no menu entry or
  dependency resolution.
- **Tardis needs Node 20+.** The 10.1/10.2 MB figures exclude Node.
- **Electron's 275 MB is a raw runtime directory**, not an installer. A packaged
  Electron app would compress it, but the engine is still bundled.
- **RSS overcounts shared pages.** Tauri's summed RSS (333 MB) is much further
  from its PSS (123 MB) than Electron's. Use PSS for cross-host comparison.
- **PNG size is not quality.** Different rasterizers encode different bytes; a
  smaller PNG does not mean a better frame.

## Still missing for M4

- A true cold boot with dropped page caches.
- A system package (`.deb`/RPM) with dependency resolution; AppImage is the
  portable artifact for now.
- A second, more demanding app before drawing broader conclusions.
- Re-run on a machine with a working GPU to show the accelerated paths.

The render benchmark (`BENCH-RENDER.md`) still shows the internal losses: the
1k-row scroll is 122 fps, but a full React update is 47.03 ms and RSS is
131.9 MB. Node alone is 51 MB, so the original 60 MB gate cannot be met with the
Node host.
