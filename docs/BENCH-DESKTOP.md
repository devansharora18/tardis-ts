# Desktop benchmark — Tardis vs Electron

`npm run bench:desktop` builds a browser bundle of the shared React app and
runs it on Tardis and Electron three times. Both hosts capture the same
1,000-row page to a PNG and exit.

## The app

`bench/desktop/app.mjs` is one React component: a header with a counter button
and an input, then 1,000 text rows. Both hosts render that exact module.

- **Tardis** imports the module directly. `bin/tardis.mjs` mounts it in
  `NativeWindow`; the native side runs Stylo/Taffy/Parley layout and Vello CPU
  paint. Node, the napi addon and winit are part of the measured process.
- **Electron 45.6.1** loads `bench/desktop/dist`, a Vite production bundle of the
  same module rendered with React DOM in a 1280×800 `BrowserWindow`. It captures
  with `webContents.capturePage()` once 1,000 `[data-row]` nodes exist.

Both run with `NODE_ENV=production`. Electron gets `--no-sandbox` and
`app.disableHardwareAcceleration()`: this host is Xvfb with no usable GPU, and
Tardis's window path is CPU-only, so this compares CPU rendering on both sides.

## Method

- 3 runs per host; the table reports the median.
- **Capture** is spawn to PNG mtime. **Exit** is spawn to process exit.
- Peak memory samples the whole process tree every 5 ms. `RSS` is the sum of
  `VmRSS`; `PSS` is the sum of `Pss` from `smaps_rollup`. Summed PSS does not
  double-count shared pages, so it is the fairer figure for a multi-process host.
- Host: Linux, Xvfb `:65` at 1400×900, release native addon, warm page cache.
  This is not a cold-boot measurement.

## Result on this host (2026-12-06)

| Host | Processes | Capture | Exit | Peak RSS | Peak PSS | PNG |
|---|---:|---:|---:|---:|---:|---:|
| Tardis (`bin/tardis.mjs`) | 1 | **365.3 ms** | **372.5 ms** | **119.4 MB** | **86.3 MB** | 303 KB |
| Electron 45.6.1 | 6 | **761.3 ms** | **796.6 ms** | **622.0 MB** | **297.7 MB** | 191 KB |

On this simple app and this host, Tardis reaches the capture in about **48%** of
Electron's time, and its peak PSS is about **29%** of Electron's. That is the
honest result for this workload. It is not a general web-platform win.

## Losses and caveats

- **Compatibility is much narrower.** Tardis supports the HTML/CSS this app
  uses; it is not Chromium. The input placeholder is not painted, and default
  form controls differ. A CSS-heavy app would exercise missing features and
  could fail outright.
- **The app is deliberately small.** 1,000 rows stress layout and paint, not
  video, canvas, WebGL, complex selectors, or a large JS framework graph.
- **Both sides are CPU-rendered.** On a GPU desktop Electron may composite
  faster; Tardis's window presentation still uses the CPU (its Vello GPU
  headless path works, the window path needs DRI3).
- **Tardis runs from the source tree.** Electron runs from its packaged binary.
  This is not installer-to-installer, and Tardis still needs packaging work.
- **RSS overcounts shared pages.** PSS is the fairer number; it still favors
  Tardis by about 3.4×.
- **Warm cache.** Run three is faster than a cold first launch after boot.
- **PNG size is not quality.** The two rasterizers encode different bytes; a
  smaller PNG does not mean a better frame.

## Still missing for M4

- **Tauri** on the same bundle and measurement harness (WebKitGTK 2.54.1 is
  present; the Tauri CLI is not installed yet).
- A packaged Tardis build, then installer size and true cold start for all three.
- A second, more demanding app before drawing broader conclusions.

The render benchmark (`BENCH-RENDER.md`) still shows the losses: the 1k-row
scroll is 122 fps, but a full React update is 47.03 ms and RSS is 131.9 MB. Node
alone is 51 MB, so the original 60 MB gate cannot be met with the Node host.
