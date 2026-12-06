# Desktop benchmark — Tardis vs Electron vs Tauri

`npm run bench:desktop` builds a browser bundle of the shared React app and
runs it on every available host three times. Each host captures the same
1,000-row page to a PNG and exits.

## The app

`bench/desktop/app.mjs` is one React component: a header with a counter button
and an input, then 1,000 text rows. Every host renders that exact module.

- **Tardis** imports the module directly. `bin/tardis.mjs` mounts it in
  `NativeWindow`; the native side runs Stylo/Taffy/Parley layout and Vello CPU
  paint. Node, the napi addon and winit are part of the measured process.
- **Electron 45.6.1** loads `bench/desktop/dist`, a Vite production bundle of the
  same module rendered with React DOM in a 1280×800 `BrowserWindow`, and calls
  `webContents.capturePage()`.
- **Tauri 2.13.0** embeds the same `dist` bundle at compile time and opens a
  1280×800 window through system **WebKitGTK 2.54.1**. The page calls a `ready`
  command; Rust takes a WebKitGTK snapshot of the visible view and writes it.

All three run with `NODE_ENV=production`. Electron gets `--no-sandbox` and
`app.disableHardwareAcceleration()`. Tauri gets `GDK_BACKEND=x11`,
`WEBKIT_DISABLE_COMPOSITING_MODE=1` and `WEBKIT_DISABLE_DMABUF_RENDERER=1`.
This host is Xvfb with no usable GPU, and Tardis's window path is CPU-only, so
this compares CPU rendering on every side.

The **ready gate** is the same in spirit for all hosts: 1,000 `[data-row]`
nodes exist and two animation frames have passed. Tardis waits two 16 ms poll
ticks instead of calling `requestAnimationFrame`. Capture starts after the gate.

## Method

- 3 runs per host; the table reports the median.
- **Capture** is spawn to PNG mtime. **Exit** is spawn to process exit.
- Peak memory samples the whole process tree every 5 ms. `RSS` is the sum of
  `VmRSS`; `PSS` is the sum of `Pss` from `smaps_rollup`. Summed PSS does not
  double-count shared pages, so it is the fairer figure for multi-process hosts.
- Host: Linux, Xvfb `:65` at 1400×900, release builds, warm page cache. This is
  not a cold-boot measurement.
- Tauri must be built once with `npm run bench:tauri:build`; without the binary
  the harness skips it.

## Result on this host (2026-12-06)

| Host | Processes | Capture | Exit | Peak RSS | Peak PSS | PNG |
|---|---:|---:|---:|---:|---:|---:|
| Tardis (`bin/tardis.mjs`) | 1 | **390.7 ms** | **398.9 ms** | **122.2 MB** | **91.6 MB** | 303 KB |
| Tauri 2.13 / WebKitGTK 2.54 | 3 | **463.7 ms** | **474.1 ms** | **333.2 MB** | **122.5 MB** | 159 KB |
| Electron 45.6.1 | 6 | **769.7 ms** | **806.1 ms** | **616.3 MB** | **267.4 MB** | 191 KB |

On this simple app and this host, Tardis reaches the capture in about **51%** of
Electron's time, and Tauri in about **60%**. Peak PSS is **92 MB** for Tardis,
**123 MB** for Tauri and **267 MB** for Electron. Tardis is the fastest and
smallest; Tauri is the middle; Electron is the heaviest.

That is the honest result for this workload. It is not a general web-platform
win: Tardis is the least compatible of the three.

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
  the installed WebKitGTK version, unlike Electron's bundled Chromium. That also
  makes Tauri's results less portable between machines.
- **The packaging differs.** Tardis runs from the source tree; Tauri embeds the
  bundle in a release binary; Electron loads the bundle from disk. This is not
  installer-to-installer.
- **RSS overcounts shared pages.** Tauri's summed RSS (333 MB) is much further
  from its PSS (122 MB) than Electron's. Use PSS for cross-host comparison.
- **Warm cache.** Run three is faster than a cold first launch after boot.
- **PNG size is not quality.** Different rasterizers encode different bytes; a
  smaller PNG does not mean a better frame.

## Still missing for M4

- A packaged Tardis build, then installer size and true cold start for all three.
- A second, more demanding app before drawing broader conclusions.
- Re-run on a machine with a working GPU to show the accelerated paths.

The render benchmark (`BENCH-RENDER.md`) still shows the internal losses: the
1k-row scroll is 122 fps, but a full React update is 47.03 ms and RSS is
131.9 MB. Node alone is 51 MB, so the original 60 MB gate cannot be met with the
Node host.
