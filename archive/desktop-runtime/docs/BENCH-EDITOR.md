# Editor parity — Tardis vs Electron

The same React editor UI runs on both shells:

- `examples/editor/ui.tsx` owns the layout, tabs, code view, file tree, inline
  forms and state.
- **Tardis** supplies a synchronous Node `fs` backend; the native window renders
  the UI with `@tardis/react`.
- **Electron** loads a Vite bundle of the same `ui.tsx` with React DOM, and uses
  a preload/IPC bridge to the same filesystem API in the main process.

Scenario: open `examples/editor/workspace`, edit `src/app.tsx` in the textarea,
use the Explorer toolbar. Both shells render 1280×800. Electron is pinned to
X11 with the menu hidden.

## Startup and memory

5 runs each; spawn → 1280×800 PNG. Peak memory samples the process tree every
5 ms.

| Shell | Capture | Peak RSS | Peak PSS | Artifact |
|---|---:|---:|---:|---|
| Tardis (packaged) | **374.3 ms** | **116.2 MB** | **85.2 MB** | 28 MB unpacked |
| Electron 45.6.1 | **529.6 ms** | **480.9 MB** | **210.2 MB** | 275 MB runtime |

Tardis starts in about **71%** of Electron's time and uses about **40%** of its
PSS. The capture times include a PNG encode on both sides.

## Typing latency

3 rounds × 30 keys each, XTEST injection, status-free sampling of the code
textarea around the caret. This measures key-press → glyph paint, not React
state commit.

| Shell | Median | p95 | Samples |
|---|---:|---:|---:|
| Tardis | **9.50 ms** | **11.74 ms** | 84 / 90 |
| Electron | **6.68 ms** | **7.84 ms** | 81 / 90 |

Electron is about **30% faster** at the editor's typing paint path. Tardis is
still under a 16.7 ms frame. The missed samples are from the character moving
outside the sampled region as the line grows; they are not input drops.

## What is identical

- The React component tree and all editor UI code.
- The Electron file bridge was exercised end-to-end with real X11 clicks:
  create `untitled.tsx`, type `hello`, save (the file contains `hello`), then
  delete (the file is removed). The Tardis flow was verified the same way.
- File tree, tabs, syntax colors, minimap, terminal strip, status bar.
- Create/rename/delete forms and save behavior.
- The workspace files and the key sequence.

## What differs

- **Renderer**: Tardis drives Blitz/Vello; Electron uses Chromium/React DOM.
- **File bridge**: direct Node `fs` versus synchronous preload/IPC. The IPC path
  is a real difference; it shows up in startup and memory, not in the shared UI.
- **Font rasterization** and default form metrics differ; the PNG sizes differ.
- The editor typing rows predate the event-driven input wake. A later 3-round
  re-run measured 9.6–10.2 ms for Tardis and 6.6–7.0 ms for Electron, within
  run-to-run noise.
- **Artifact**: Tardis is a 28 MB unpacked app directory; Electron is a 275 MB
  runtime directory. Neither row is an installer. The startup/memory rows
  predate HTTP/TLS image support; the unpacked size was re-measured after it.

## Caveats

- Xvfb with CPU rendering on both sides; no GPU compositor or physical vsync.
- The workspace is small; a 10k-line file would exercise layout and scrolling
  differently.
- The typing region misses 2–3 keys per round when the line grows; use the
  sample counts, not 30/30.
- Real IME composition is not exercised here; the synthetic preedit/commit test
  covers the native event path.
- The editor work also fixed live redraws to resolve layout before painting and
  added a post-key input readback; without those, React state/status could lag
  the native textarea.
- The Electron build is not packaged as an installer; use the raw runtime size.

## Reproduce

```sh
npm run bench:editor:build
DISPLAY=:67 npm run bench:editor:shell
DISPLAY=:67 npm run bench:editor:typing
```

`BENCH_RUNS`, `BENCH_ROUNDS` and `BENCH_KEYS` override the defaults.
