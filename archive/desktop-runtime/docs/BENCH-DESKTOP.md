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
  app with system Node. The tarball is **10.9 MB** (28 MB unpacked).
- **Tardis (AppImage)** wraps that directory in a single-file portable executable
  using `appimagetool`. It still runs on system Node; FUSE mounts the image.
  The AppImage is **10.9 MB**.
- **Electron 45.6.1** loads the Vite production bundle with React DOM in a
  1280×800 `BrowserWindow`, and calls `webContents.capturePage()`.
- **Tauri 2.13.0** embeds the same bundle at compile time and opens a 1280×800
  window through system **WebKitGTK 2.54.1**. The page calls a `ready` command;
  Rust takes a WebKitGTK snapshot of the visible view and writes it.

All run with `NODE_ENV=production`. Electron is forced onto X11
(`--ozone-platform=x11` plus an X11 session environment) and its menu bar is
hidden so its capture is 1280×800. Tauri gets `GDK_BACKEND=x11`,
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
  double-count pages inside the measured tree, but it still depends on what
  other processes share the same libraries.
- Host: Linux, Xvfb `:65` at 1400×900, release builds, warm page cache. This is
  not a cold-boot measurement.
- Run-to-run spread was about ±5% for Electron and Tauri and ±3% for Tardis.
  Differences smaller than that are noise.
- Tauri must be built once with `npm run bench:tauri:build`; the packaged rows
  need `npm run bench:pack` and `npm run bench:appimage`.

## Result on this host (2026-12-06)

| Host | Processes | Capture | Exit | Peak RSS | Peak PSS | PNG |
|---|---:|---:|---:|---:|---:|---:|
| Tardis (source) | 1 | **372.1 ms** | **382.4 ms** | **123.3 MB** | **93.0 MB** | 303 KB |
| Tardis (packaged dist) | 1 | **369.0 ms** | **379.3 ms** | **121.7 MB** | **89.3 MB** | 303 KB |
| Tardis (AppImage) | 1 | **460.1 ms** | **467.9 ms** | **120.2 MB** | **90.1 MB** | 303 KB |
| Electron 45.6.1 | 6 | **450.0 ms** | **475.9 ms** | **497.0 MB** | **225.0 MB** | 136 KB |
| Tauri 2.13 / WebKitGTK 2.54 | 3 | **516.0 ms** | **523.8 ms** | **334.7 MB** | **212.6 MB** | 159 KB |

The unpacked Tardis app is the fastest at **369 ms**, about **18%** faster than
Electron. Wrapping it in an AppImage adds about **91 ms** for the FUSE mount,
which lands it at **460 ms** — within noise of Electron's **450 ms** and ahead of
Tauri's **516 ms**. On this host Electron starts faster than Tauri.

Peak PSS is **89–93 MB** for Tardis, **225 MB** for Electron and **213 MB** for
Tauri. Tardis uses roughly **40%** of Electron's PSS, not the one-third claimed
by earlier runs. Tauri and Electron are much closer on memory than their RSS
figures suggest.

### Correction from the first run

The first Electron numbers (775 ms / 265 MB PSS) were captured while Electron
selected the host's Wayland session instead of Xvfb, even though `DISPLAY`
pointed at the benchmark display. Forcing the X11 Ozone backend and hiding the
menu bar moved Electron to 450 ms / 225 MB PSS and restored a 1280×800 capture.
The table above replaces those numbers. The earlier Tauri PSS of 123 MB also
moved to 213 MB after stray WebKit processes were cleaned up; PSS shares pages
across every process on the machine, so it is not stable across benchmark
sessions.

## Distribution size

These are build artifacts; the RPM is the only system package. They are not
directly comparable without the system dependency they assume.

| Host | Artifact | Size | External runtime |
|---|---|---|---|
| Tardis | `bench/desktop/pack.tar.gz` | **10.9 MB** (28 MB unpacked) | Node 20+, OpenSSL 3 |
| Tardis | `bench/desktop/tardis-bench.AppImage` | **10.9 MB** | Node 20+, FUSE, OpenSSL 3 |
| Tardis | `bench/desktop/tardis-bench-0.0.0-1.x86_64.rpm` | **8.3 MB** | Node 20+, OpenSSL 3 |
| Tauri | release binary | **11.1 MB** | WebKitGTK 4.1 |
| Electron | `node_modules/electron/dist` | **275 MB** | none (bundles Chromium) |

The RPM is smallest; Tardis and Tauri land at nearly the same footprint. Tardis depends on the user's
Node, Tauri on system WebKitGTK, and Electron carries its own browser engine and
is about 25× larger.

## Cold artifact test

`BENCH_COLD=1` evicts each host's app files with `posix_fadvise(DONTNEED)` before
every run. This is **not** a full cold boot: the kernel, Node, X11 and system
libraries stay warm. It isolates how much the app's own files cost.

| Host | Warm | Cold app files | Delta |
|---|---:|---:|---:|
| Tardis (source) | 372.1 ms | 405.7 ms | +33.6 ms |
| Tardis (packaged dist) | 369.0 ms | 406.6 ms | +37.6 ms |
| Tardis (AppImage) | 460.1 ms | 467.6 ms | +7.5 ms |
| Electron | 450.0 ms | 576.6 ms | +126.6 ms |
| Tauri | 516.0 ms | 511.6 ms | −4.4 ms (noise) |

Cold figures are 3-run medians; warm figures are 5-run medians. The startup,
memory and timing figures predate HTTP/TLS image support; the package sizes
were re-measured after it. The cold medians
varied by roughly ±5–10%, so treat deltas as directional. A true cold boot needs
`drop_caches` or a reboot, and this host does not grant either.

## Losses and caveats

- **Compatibility is much narrower for Tardis.** It supports the HTML/CSS this
  app uses; it is not Chromium or WebKit. Default form controls differ, and a
  CSS-heavy app could fail outright.
- **The app is deliberately small.** 1,000 rows stress layout and paint, not
  video, canvas, WebGL, complex selectors, or a large JS framework graph.
- **All three are CPU-rendered here.** On a GPU desktop Electron and Tauri may
  composite faster. Tardis's window presentation still uses the CPU; its Vello
  GPU headless path works, the window path needs DRI3.
- **Tauri uses the system webview.** Its rendering, startup and memory depend on
  the installed WebKitGTK version, unlike Electron's bundled Chromium.
- **AppImage needs FUSE.** Without it the fallback is
  `--appimage-extract-and-run`, which is slower and not measured here.
- **Tardis needs Node 20+ and OpenSSL 3.** The 10.9 MB figures exclude both.
  HTTPS image fetches use native-tls, so the addon links `libssl.so.3`.
- **Electron's 275 MB is a raw runtime directory**, not an installer.
- **PSS is not perfectly portable.** It is shared-page sensitive; the Tauri and
  Electron numbers moved when stray processes were cleaned up. Use RSS for size
  and PSS only as a rough cross-host signal.
- **PNG size is not quality.** Different rasterizers encode different bytes; a
  smaller PNG does not mean a better frame.
- **Dioxus Native is the renderer-only control.** On the same Blitz + Vello CPU
  stack it runs the 1k page at 48 MB RSS and 4.2–5.5 ms typing; see
  [`BENCH-DIOXUS.md`](BENCH-DIOXUS.md). That isolates the Node/React host cost.

## Still missing for M4

- A true cold boot with dropped page caches.
- A `.deb` package with dependency resolution; the Fedora RPM and AppImage
  cover Fedora and portable Linux.
- A second, more demanding app before drawing broader conclusions.
- Re-run on a machine with a working GPU to show the accelerated paths.

The render benchmark (`BENCH-RENDER.md`) still shows the internal losses: the
1k-row scroll is 122 fps, but a full React update is 47.03 ms and RSS is
131.9 MB. Node alone is 51 MB, so the original 60 MB gate cannot be met with the
Node host.
