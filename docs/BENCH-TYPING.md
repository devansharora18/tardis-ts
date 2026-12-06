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
| Tardis | **4.60 ms** | **5.69 ms** | 4.51, 4.56, 4.61, 4.69, 4.59 |
| Electron 45.6.1 | **4.61 ms** | **5.44 ms** | 4.44, 4.62, 4.60, 4.79, 4.57 |

All 150 samples per host were detected; none missed.

**There is no measurable difference on this host.** Both sit at roughly
4.6 ms, and the run-to-run spread is larger than the gap between them. This is
the honest result: Tardis is not slower, but this harness cannot claim it is
faster.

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
