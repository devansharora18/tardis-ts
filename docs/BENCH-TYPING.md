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

- Xvfb `:66`, 1400×900. Electron is forced onto X11 with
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
| Tardis | **8.60 ms** | **10.02 ms** | 8.42, 8.82, 8.66, 8.50, 8.26 |
| Electron 45.6.1 | **4.68 ms** | **5.68 ms** | 4.63, 4.63, 4.75, 4.79, 4.44 |

All 150 samples per host were detected; none missed.

**Electron is about 1.8× faster on this workload.** Tardis still lands under a
16.7 ms frame, but its key → status update is slower. The earlier 4.60 vs
4.61 ms table was measured before live redraws resolved pending layout; it was
paint without the React status update and is retired. After the layout fix, the
gap is real and repeatable.

## Caveats

- **The harness has a floor.** XTEST delivery, the X server round trip and the
  polling loop cost several milliseconds. A difference below roughly 0.5 ms is
  not resolvable here.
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

## Editor-specific (Tardis only)

The real editor is heavier than the typing app. `npm run bench:editor-typing`
opens `examples/editor` in edit mode and measures the same key-press → text-glyph
paint path in the code textarea.

| Run | Median | Samples |
|---|---:|---:|
| 3 × 30 keys | **9.99 ms** | 84 / 90 |

Per-round medians were 10.20, 10.14 and 9.69 ms; p95 was 12.50 ms. The editor is
still under a 16.7 ms frame, but it costs about **5 ms more per key** than the
generic textarea app.

This is not an apples-to-apples Electron comparison: there is no Electron build
of the editor in this tree. The generic typing benchmark is the cross-host
reference (8.60 vs 4.68 ms); the editor row measures Tardis only. It samples the
textarea glyph, not the React status text, so it does not isolate the React
commit from native input paint.

The editor also exposed two live-update bugs that were fixed in the same pass:
pending layout is now resolved before every redraw, and keyboard/IME commits
schedule a post-event input readback so React state matches the native editor.
