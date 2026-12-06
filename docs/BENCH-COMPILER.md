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
| **Compiled Tardis** | **29.5 ms** | **330.1 ms*** | **43.2 MB** | **37.7 MB** | **23 MB** |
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
| Compiled Tardis | **4.51 ms** | **5.76 ms** | **35.8 MB** |
| Dioxus Native | 5.46 ms | 5.52 ms | 35.7 MB |
| Tardis (runtime React) | 6.99 ms | 8.67 ms | ~102 MB |
| Electron 45 | 4.72 ms | 5.77 ms | not measured |

Typing now **matches Dioxus Native** (4.51 vs 4.2–5.5 ms) and is faster than the
runtime React host (6.99 ms). Earlier Dioxus runs measured 4.20 ms on a quieter
host; treat absolute typing medians as ±1 ms and compare hosts in the same
session.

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
  workload: 43.2 MB vs 48 MB, 29.5 ms vs 48.2 ms ready, 4.51 ms vs 4.2–5.5 ms
  typing. It is **not** full React compatibility: components and children are inlined,
  component `useState` and `useEffect` work for static instances,
  conditional elements, string/object-array `.map` with index, spread/length/slice/filter, nested object
  fields, derived locals and component-scoped locals work,
  other hooks and npm are out.
- The compiled tarball is **9.5 MB** versus the runtime React tarball's 10.9 MB,
  and neither needs Electron's 275 MB browser runtime.
- Fine-grained codegen is the next step for large reactive updates; the initial
  render already matches the Rust control.
- Reactive updates on the 1k list are not benchmarked here; the initial
  render/memory are. The runtime patcher skips unchanged subtrees, but the app
  function still rebuilds the element tree.

## Reproduce

```sh
DISPLAY=:67 npm run bench:compiler
```

The exact generated binary path is printed by `build`.

## Caveats

- React subset, not React. Unsupported syntax fails at build time.
- External capture, Xvfb, CPU rendering, warm caches, no true cold boot.
- The generated project points at the local runtime by absolute path.
