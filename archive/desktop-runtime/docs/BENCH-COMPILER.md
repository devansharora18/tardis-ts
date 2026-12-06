# Compiled TSX benchmark — React source, Rust runtime

The compiler turns a React TSX subset into a native binary with no Node or
JavaScript engine. This benchmark compares that binary with the runtime React
host, Dioxus Native and Electron on the same 1k-row page.

![Compiled Tardis 1k list](screenshots/compiled-list.png)

## The app

- 1,280×800, header, counter, input and 1,000 rows.
- `compiler/fixtures/list.tsx` uses `Array.from({ length: 1000 }, ...)` and the
  same row text as the other hosts.
- The compiled app uses `tardis-runtime` on Blitz 0.3 + Vello CPU.
- The runtime React host is the packaged Tardis build from `BENCH-DESKTOP.md`.
- Dioxus Native 0.8 alpha uses the same Blitz + Vello CPU stack.
- Electron and Tauri rows are the existing desktop medians.

## Desktop startup and memory

| Host | Ready | Capture | Peak RSS | Peak PSS | Artifact |
|---|---:|---:|---:|---:|---:|
| **Compiled Tardis** | **29.9 ms** | **330.4 ms*** | **42.5 MB** | **37.1 MB** | **23 MB** |
| Dioxus Native 0.8 alpha | 48.2 ms | 355.8 ms* | 48.0 MB | 39.9 MB | 23 MB |
| Tardis (runtime React) | — | 369.0 ms | 121.7 MB | 89.3 MB | 10.9 MB + Node |
| Electron 45 | — | 450.0 ms | 497.0 MB | 225.0 MB | 275 MB |

\\*External X11 capture. Compiled Tardis and Dioxus both print `READY` after
their first render; the capture adds Python/X11/PNG cost, so compare `READY`
and `capture` separately.

Compiled Tardis uses **2.8× less RSS than the runtime React host** and **12×
less than Electron**. In this run it is also faster to ready and to capture than
Dioxus Native, and slightly smaller in RSS.

## Typing latency

Same XTEST harness, 30 keys, controlled textarea and status line. These runs
were taken side by side on the same display.

| Host | Median | p95 | Peak RSS |
|---|---:|---:|---:|
| Compiled Tardis | **4.81 ms** | **6.29 ms** | **39.6 MB** |
| Dioxus Native | 5.46 ms | 5.52 ms | 35.7 MB |
| Tardis (runtime React) | 6.99 ms | 8.67 ms | ~102 MB |
| Electron 45 | 4.72 ms | 5.77 ms | not measured |

Typing is inside the Dioxus Native band (4.81 vs 4.2–5.5 ms) and faster than the
runtime React host (6.99 ms). Runs of the same compiled fixture have measured
4.51–5.16 ms, so treat absolute typing medians as ±1 ms and compare hosts in the
same session. The benchmark fixtures themselves did not change.

## Click-to-paint on the 1k list

One XTEST click on the header `count` button, then polling the button pixels
until they change. The click updates one state value; the app rebuilds the full
element tree, patches the 1,000 rows and paints.

| Host | Median | p95 | Peak RSS |
|---|---:|---:|---:|
| Compiled Tardis | **8.93 ms** | **10.67 ms** | **46.6 MB** |

24 clicks across three runs, 8 per run, no missed samples. **8.93 ms is inside
a 60 Hz frame (16.7 ms).** This is the full click-to-paint path on Xvfb with
software paint: XTEST dispatch, event handling, element rebuild, patch and
paint. It is not an Electron comparison; Electron was not measured with this
harness. Peak RSS is higher than the typing run because the 1k-row window is
open.

## Size

| Artifact | Size | Runtime |
|---|---:|---|
| Compiled Tardis binary | **23 MB** | none |
| Compiled Tardis tarball | **9.5 MB** | none |
| Dioxus Native binary | 23 MB | none |
| Tardis runtime React tarball | 10.9 MB | Node 20+, OpenSSL 3 |
| Electron runtime | 275 MB | none (bundles Chromium) |

## Reading

- Moving React semantics to build time removes the Node floor. The compiled app
  is **79 MB smaller** than the runtime React host on the same page.
- The compiler prototype matches or beats the Dioxus Native renderer on this
  workload: 42.5 MB vs 48 MB, 29.9 ms vs 48.2 ms ready, 4.81 ms vs 4.2–5.5 ms
  typing. It is **not** full React compatibility: components and children are
  inlined, component `useState` and `useEffect` work for static instances,
  keyed `.map` rows and conditional branches, and effect cleanups run on unmount;
  conditional elements,
  string/object-array `.map` with index, spread/length/negative-slice/filter,
  nested
  object fields, derived locals and component-scoped locals work, other hooks
  and npm are out.
- The compiled tarball is **9.5 MB** versus the runtime React tarball's 10.9 MB,
  and neither needs Electron's 275 MB browser runtime.
- A click that changes state on the 1k list paints in **8.93 ms** median
  (10.67 ms p95), inside a 60 Hz frame. The app function still rebuilds the full
  element tree and the patcher updates text in place; fine-grained updates are
  the next optimization, not a prerequisite for interactivity.

## Reproduce

```sh
DISPLAY=:67 npm run bench:compiler
DISPLAY=:67 BENCH_CLICKS=0 npm run bench:compiler   # skip click-to-paint
```

The exact generated binary path is printed by `build`.

## Caveats

- Typing has measured 4.51–5.16 ms across runs on this host; the generated
  typing fixture did not change. The RSS, ready and click numbers come from the
  latest full run, not mixed across hosts.
- The click harness measures one click at a time with Xvfb paint; it does not
  exercise rapid multi-click queues or real-GPU presentation.
- React subset, not React. Unsupported syntax fails at build time.
- External capture, Xvfb, CPU rendering, warm caches, no true cold boot.
- The generated project points at the local runtime by absolute path.
