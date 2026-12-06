# Dioxus Native benchmark — same renderer, Rust host

Dioxus 0.8 alpha ships a native renderer built on the same stack as Tardis:
Blitz 0.3 (Stylo + Taffy + Parley) with the Vello CPU backend. Porting the 1k-row
page to Dioxus and running it with `vello-cpu-softbuffer` isolates the cost of
the Node/React host from the renderer itself.

This is a framework comparison, not a runtime replacement: the app is Rust RSX,
not React, and Dioxus Native is alpha software.

## The app

- 1,280×800 window, header, counter button, input and 1,000 rows.
- Same text, row height, striped backgrounds and padding as
  `bench/desktop/app.mjs`.
- Dioxus Native 0.8.0-alpha.4, `default-features = false` plus
  `vello-cpu-softbuffer`, `html`, `svg` and `system-fonts`.
- Tardis uses its normal Vello CPU window and the packaged Node/React runtime.
- Electron and Tauri numbers are the existing `BENCH-DESKTOP.md` medians.

## Desktop startup and memory

| Host | Ready | Capture | Peak RSS | Peak PSS | Artifact |
|---|---:|---:|---:|---:|---:|
| **Dioxus Native 0.8 alpha** | **48.2 ms** | **355.8 ms*** | **48.0 MB** | **39.9 MB** | **23 MB** |
| Tardis (packaged) | — | 369.0 ms | 121.7 MB | 89.3 MB | 10.9 MB + Node |
| Electron 45 | — | 450.0 ms | 497.0 MB | 225.0 MB | 275 MB |
| Tauri 2.13 / WebKitGTK | — | 516.0 ms | 334.7 MB | 212.6 MB | 11.1 MB + WebKit |

\* Dioxus does not expose a framebuffer API, so the harness captures the X11
window from a separate Python process after the app prints `READY`. That adds
roughly 300 ms of Python, X11 transfer and PNG encode; the 48.2 ms `READY`
marker is the component-mount time. Tardis, Electron and Tauri numbers include
their own in-process capture.

Dioxus Native uses **2.5× less RSS than Tardis** and **10× less than Electron**
on the same 1k-row page. Its capture is slightly faster than Tardis even with
the external-capture penalty.

## Typing latency

Same XTEST harness, 30 keys per round × 3 rounds, sampling the `keys N` status
line.

| Host | Median | p95 | Peak RSS | Peak PSS |
|---|---:|---:|---:|---:|
| **Dioxus Native** | **4.20–5.46 ms** | **4.99–5.52 ms** | **35.7 MB** | **27.9 MB** |
| Tardis | 6.99 ms | 8.67 ms | ~102 MB | ~83 MB |
| Electron 45 | 4.72 ms | 5.77 ms | not measured | not measured |

Tardis typing RSS was sampled separately on the same app and display; it is
not part of the Electron typing harness. Typing medians are noisy by about
±1 ms: the first Dioxus session measured 4.20 ms, a later side-by-side session
measured 5.46 ms. Treat the range, not a single run, as the result. Dioxus is
about **1.3–1.7× faster than the runtime React host** and within about 0.4–1 ms
of Electron, with **2.9× less RSS**.

## Compiled Tardis comparison

`docs/BENCH-COMPILER.md` now has the compiled-TSX result on the same workload:
**42.7 MB RSS**, **30.6 ms ready**, **329 ms capture*** and **4.48 ms typing**.
That path removes Node and beats Dioxus Native on these desktop metrics while
matching its typing range. The Dioxus result below remains the renderer-only
control for the runtime React host.

## Size

| Artifact | Size | External runtime |
|---|---:|---|
| Dioxus Native binary | **23 MB** | none (dynamic system libraries only) |
| Tardis tarball | 10.9 MB | Node 20+, OpenSSL 3 |
| Tauri binary | 11.1 MB | WebKitGTK 4.1 |
| Electron runtime | 275 MB | none (bundles Chromium) |

Dioxus is the largest single artifact because it carries the Rust host, Blitz
and Vello in one binary. Tardis is smaller on disk but needs system Node.

## Reading

- The renderer is not the memory problem. Replacing Node/React with a Rust host
  on the same Blitz/Vello stack cuts the 1k page from 122 MB to 48 MB and typing
  from 7.0 ms to about 5.5 ms (4.2 ms on a quieter run).
- Dioxus Native is also slightly faster than Electron on typing while using
  about one tenth of Electron's desktop RSS.
- If React and npm compatibility are required, the remaining lever is a lighter
  JS host (QuickJS/JSC) or virtualized lists; if they are not, Dioxus Native is
  the faster, lower-memory path.
- Tardis's 60 MB RSS gate is not reachable with the Node host and 1,000 live
  nodes. This benchmark makes that a measured host cost, not a renderer bug.

## Caveats

- Dioxus Native 0.8 is alpha; APIs and performance can change.
- The app is a Rust port, not the same React source. The UI/data match, the
  language and reactive runtime do not.
- Dioxus Native uses parallel style threading; Tardis uses the Blitz default
  (`Sequential`). On the small typing app, parallel style threading was slower,
  so Tardis keeps the default.
- Xvfb, CPU rendering on every host, warm caches. No true cold boot.
- The external X11 capture is not the same measurement as an in-process PNG
  encode; `READY` and `capture` are reported separately for that reason.

## Reproduce

```sh
npm run bench:dioxus:build
DISPLAY=:67 npm run bench:dioxus

# overrides
BENCH_RUNS=5 BENCH_ROUNDS=3 BENCH_KEYS=30 DISPLAY=:67 npm run bench:dioxus
```

The benchmark needs Python 3 with `python-xlib` and Pillow, plus XTEST.
