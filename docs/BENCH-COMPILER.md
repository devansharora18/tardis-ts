# Compiled TSX benchmark — React source, Rust runtime

The compiler turns a React TSX subset into a native binary with no Node or
JavaScript engine. This benchmark compares that binary with the runtime React
host, Dioxus Native and Electron on the same 1k-row page.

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
| **Compiled Tardis** | **81.8 ms** | **387.4 ms*** | **41.5 MB** | **33.5 MB** | **23 MB** |
| Dioxus Native 0.8 alpha | 48.2 ms | 355.8 ms* | 48.0 MB | 39.9 MB | 23 MB |
| Tardis (runtime React) | — | 369.0 ms | 121.7 MB | 89.3 MB | 10.9 MB + Node |
| Electron 45 | — | 450.0 ms | 497.0 MB | 225.0 MB | 275 MB |

\\*External X11 capture. Compiled Tardis and Dioxus both print `READY` after
their first render; the capture adds Python/X11/PNG cost, so compare `READY`
and `capture` separately.

Compiled Tardis uses **2.9× less RSS than the runtime React host** and **12×
less than Electron**, and is slightly below Dioxus Native. It pays about 34 ms
more startup than Dioxus Native in this prototype.

## Typing latency

Same XTEST harness, 30 keys, controlled textarea and status line. These runs
were taken side by side on the same display.

| Host | Median | p95 | Peak RSS |
|---|---:|---:|---:|
| Compiled Tardis | **5.83 ms** | **6.94 ms** | **40.6 MB** |
| Dioxus Native | 5.46 ms | 5.52 ms | 35.7 MB |
| Tardis (runtime React) | 6.99 ms | 8.67 ms | ~102 MB |
| Electron 45 | 4.72 ms | 5.77 ms | not measured |

Typing is within about **0.4 ms of Dioxus Native** and faster than the runtime
React host. Earlier Dioxus runs measured 4.20 ms on a quieter host; treat
absolute typing medians as ±1 ms and compare hosts in the same session.

## Size

| Artifact | Size | Runtime |
|---|---:|---|
| Compiled Tardis binary | **23 MB** | none |
| Dioxus Native binary | 23 MB | none |
| Tardis runtime React tarball | 10.9 MB | Node 20+, OpenSSL 3 |
| Electron runtime | 275 MB | none (bundles Chromium) |

## Reading

- Moving React semantics to build time removes the Node floor. The compiled app
  is **80 MB smaller** than the runtime React host on the same page.
- The compiler prototype already matches the Dioxus Native renderer on memory
  and is close on typing. It is **not** full React compatibility: stateless
  components are inlined, conditional elements work, hooks beyond `useState`
  are missing, and npm is out.
- Startup is slower than Dioxus Native because the generated app still uses a
  generic element tree and a full initial layout. Fine-grained codegen is the
  next step.
- Reactive updates on the 1k list are not benchmarked here; the initial
  render/memory are. The runtime patcher skips unchanged subtrees, but the app
  function still rebuilds the element tree.

## Reproduce

```sh
cargo build --release --manifest-path compiler/Cargo.toml
cargo run --release --manifest-path compiler/Cargo.toml -- build compiler/fixtures/list.tsx --out /tmp/tardis-list
DISPLAY=:67 WINIT_UNIX_BACKEND=x11 /home/devansharora18/Documents/GitHub/tardisjs/compiler/target/tardis-native-target/release/tardis-generated-app
```

The exact generated binary path is printed by `build`.

## Caveats

- React subset, not React. Unsupported syntax fails at build time.
- Initial list rows use a static background, unlike the striped runtime React
  and Dioxus apps.
- External capture, Xvfb, CPU rendering, warm caches, no true cold boot.
- The generated project points at the local runtime by absolute path.
