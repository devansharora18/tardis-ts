# Typing latency — Tardis vs Electron

`npm run bench:typing` runs the same React typing app on Tardis and Electron.
An external X11 harness injects keys with XTEST and polls the status line, so
the measurement includes JavaScript, React, DOM/Blitz updates and display
presentation.

## The app

`bench/typing/app.mjs` is one React component: a controlled textarea and a
`keys N` status line. Tardis imports it directly; Electron loads a Vite bundle
of the same component with React DOM. Both windows are 1280×800.

Each keystroke updates the textarea and the status line. The harness samples
only the status region, so the caret and the textarea text cannot trigger a
false positive.

## Method

- Xvfb `:67`, 1400×900. Electron is forced onto X11 with
  `--ozone-platform=x11` and an X11 session environment; its menu bar is hidden.
- The harness focuses the textarea, injects three warm-up keys, then measures
  **30 keys per round × 5 rounds**. Each round starts a fresh app process.
- For every key it takes a baseline of the status pixels, sends a character
  through XTEST, and polls the region until it changes. Latency is
  key-press → first changed frame.
- The same Python process and the same pixel region are used for both hosts.
  X11 window positions are accounted for through the window geometry.

## Result on this host (2026-12-06)

| Host | Median | p95 | Per-round medians |
|---|---:|---:|---|
| Tardis | **6.99 ms** | **8.67 ms** | 7.03, 7.00, 6.72, 7.05, 7.05 |
| Electron 45.6.1 | **4.72 ms** | **5.77 ms** | 4.65, 4.88, 5.17, 4.36, 4.62 |

All 150 samples per host were detected; none missed.

**Tardis improved from 8.60 ms to 6.99 ms** after native input events started
waking JavaScript directly instead of waiting for the 16 ms poll timer. It is
now about 1.5× slower than Electron on this status-line surface, down from 1.8×.
Tardis still lands under a 16.7 ms frame; the remaining gap is mostly X11 event
delivery and present, not React.

The earlier 4.60 vs 4.61 ms table was measured before live redraws resolved
pending layout; it was paint without the React status update and is retired.

## Caveats

- **The harness has a floor.** XTEST delivery, the X server round trip and the
  polling loop cost several milliseconds. A difference below roughly 0.5 ms is
  not resolvable here.
- **What the 7 ms contains.** A trace on this host measured ~0.2 ms from key
  event to JS wake, ~0.5–1 ms in React, ~1.5 ms in paint and ~1.3–2.5 ms in
  present. The rest is X11 delivery and harness polling.
- **Xvfb is not a display compositor benchmark.** There is no physical display,
  vsync or GPU compositor. The same setup is used for both hosts, but the
  absolute numbers would change on a real desktop.
- **The app is intentionally small.** It measures a controlled textarea and a
  status line, not a large editor document, syntax-highlighted text, scrolling,
  or IME composition.
- **Electron is on X11, not Wayland.** The earlier desktop benchmark had a
  Wayland leak; this harness pins both hosts to X11 and hides Electron's menu.
- **The editor is not the measured app.** The editor uses the same native input
  path, but it renders and tokenizes much more code per keystroke. A future
  editor-specific run should measure that cost.

## Reproduce

```sh
Xvfb :66 -screen 0 1400x900x24 &
DISPLAY=:66 npm run bench:typing
```

`BENCH_ROUNDS` and `BENCH_KEYS` override the defaults. The harness needs
`python3-xlib` and XTEST (present on this host).

## Dioxus Native

The same typing page ported to Dioxus Native 0.8 alpha — same Blitz + Vello CPU
renderer, Rust host instead of Node/React:

| Host | Median | p95 | Peak RSS |
|---|---:|---:|---:|
| Compiled Tardis | **4.78 ms** | **5.63 ms** | **35.8 MB** |
| Dioxus Native | **4.20–5.46 ms** | **4.99–5.52 ms** | **35.7 MB** |
| Tardis (runtime React) | 6.99 ms | 8.67 ms | ~102 MB |
| Electron | 4.72 ms | 5.77 ms | not measured |

This isolates the host cost. The compiled path removes Node entirely and matches Dioxus. See [`BENCH-COMPILER.md`](BENCH-COMPILER.md) and [`BENCH-DIOXUS.md`](BENCH-DIOXUS.md).

## Editor-specific

The shared editor UI now runs on both shells; the full table is in
[`BENCH-EDITOR.md`](BENCH-EDITOR.md). 3×30 keys on the code textarea:

| Shell | Median | p95 |
|---|---:|---:|
| Tardis | **9.50 ms** | **11.74 ms** |
| Electron | **6.68 ms** | **7.84 ms** |

Electron is about 30% faster on the editor's glyph path. The generic status
benchmark improved to 6.99 vs 4.72 ms because it samples a different surface
(React status text), not the textarea glyph.
