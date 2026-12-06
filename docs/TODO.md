# TODO — desktop runtime

The active product is the desktop runtime. The frozen framework's backlog is in
`archive/docs/TODO-framework.md` and is not actionable here.

## GPU render

Headless GPU works: `cargo run -p blitz-spike -- --gpu-image grid-basic` renders
`/tmp/blitz-gpu-grid-basic.png` through `anyrender_vello` on the available Vulkan
device. It is **0.59 s / 136 MB** with software Vulkan (`llvmpipe`), above the
60 MB gate; re-measure on real hardware.

The GPU **window** uses `VelloWindowRenderer`, but Xvfb has no DRI3, so the
surface presents black here. On a host with DRI3:

```sh
cd native && cargo run -p blitz-spike -- --gpu grid-basic
# verify: window maps, paints the fixture, closes on the window manager.
```

Keep `anyrender_vello_cpu` as the headless/fallback path.

## Editor and input

- File-tree clicks, full-window EDIT, typing and SAVE are verified end to end
  with real XTEST input on Xvfb.
- Clicks now prefer the smallest React handle rect and wake the Node event loop;
  programmatic clicks use the same fallback.
- Touch events map to pointer down/move/up and a click on touch start, at scale
  factor 1.
- **Open:** live HiDPI paint (scale 2) is black for the editor window while the
  document capture is crisp. Dashboard and simple windows paint at 2x. A real
  presentation/redraw fix is needed before claiming HiDPI support; touch
  coordinates also need the same scale handling.

## RUN ON HOST — window smoke

The M0 window resizes and handles wheel scrolling. The native `--interactive`
window was verified on Xvfb with pointer, checkbox toggling and typed input
(after setting X input focus). IME and a real window manager still need a host
pass. The GPU window surface needs DRI3.

```sh
cd native && cargo run -p blitz-spike -- --window grid-basic
# verify: window maps, paints the real fixture, closes on the window manager.
# Native interactive form:
cd native && cargo run -p blitz-spike -- --interactive interactive
# verify with a real WM: click the input, type text, toggle the checkbox,
# open the select. Xvfb verifies typing after setting input focus; IME and select
# need a real WM pass.
# On this Wayland session, X11 capture needs:
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q -p blitz-spike -- --window grid-basic
```

## M1 — interactive DOM

- **Native React window done:** `NativeWindow` runs a winit thread, Node sends
  DOM commands, clicks/input are polled, controlled `<input>` works and capture
  returns PNG; Linux only, one window/process.
- **Desktop runner done:** `bin/tardis.mjs` imports `.mjs`; `--dev` loads TSX via
  Vite and re-renders on change; `--screenshot` gives a smoke path.
- Next: verify real IME/pointer drag; the Node host remains the performance
  floor (Tardis 6.99 ms / ~102 MB vs Dioxus Native 4.2–5.5 ms / 35.7 MB).
- Acceptance: React todo list, 1k-row list at **60 fps**, RSS **< 60 MB**.
  Current baseline: scroll 8.21 ms (pass), full React update 47.03 ms and
  131.9 MB RSS (fail). **Node alone is 51 MB**, so the 60 MB gate cannot be met
  with the Node host; decide whether to raise the gate or change the host. If
  neither, drop the HTML/CSS claim from the v1 pitch.

## M2 — app shell

- Scaffold (`create-tardis-desktop`), Vite dev loop and `tardis-pack` are done
  locally; the 10.9 MB tarball and 10.9 MB AppImage run with system Node 20+ and
  OpenSSL 3.
- Remaining: publish the scaffold; the Fedora RPM is done, `.deb` is open.
- Acceptance: `npx create-tardis-desktop` → dev window in **under 60 s**.

## M3 — compatibility

- Forms and file/data/HTTP images are done; focus edge cases and AccessKit
  over the DOM tree remain.
- Publish the CSS support table; keyboard-only todo app.

## M4 — benchmark

- One identical app on Electron, Tauri and Tardis.
- Comparison done: packaged Tardis **369 ms / 121.7 MB RSS** (89.3 MB PSS,
  10.9 MB), AppImage **460 ms / 120.2 MB** (10.9 MB), Tauri **516 ms / 334.7 MB**
  (212.6 MB PSS, 11.1 MB), Electron **450 ms / 497.0 MB** (225.0 MB PSS,
  275 MB) for the 1k-row React app (`npm run bench:desktop`;
  `docs/BENCH-DESKTOP.md`). Typing: 6.99 vs 4.72 ms (`docs/BENCH-TYPING.md`).
- Remaining: a true cold boot; the RPM size is in the distribution table.
- Dioxus Native is benchmarked in `docs/BENCH-DIOXUS.md`; a Dioxus Desktop/
  WebKitGTK variant is still open.
- The timing and memory rows predate HTTP/TLS image support. Package sizes
  were re-measured (10.9 MB tarball/AppImage, 8.3 MB RPM); re-run
  `BENCH_RUNS=5 npm run bench:desktop` on a clean X11 display for fresh
  startup/RSS numbers when the host is free.

## Compiler (Track 3C)

- Done: TSX subset → Rust, `useState`, JSX, setter events, static styles,
  `Array.from` lists, counter/input/typing/1k fixtures, native window, keyed
  per-row `useState` and `useEffect` in state/local `.map` lists, keyed state
  and effects for components inside conditionals, stateless effects in keyed
  rows, keyed DOM node moves on row reorder, effect cleanup on deps change or
  unmount, and JS-style negative slice indexes. Click-to-paint on the 1k list
  is benchmarked at **8.93 ms** median.
- Next: array pop; fine-grained updates for large lists; multi-statement effect
  bodies; source maps and source-line excerpts in errors.
- Not supported: npm, arbitrary JS, context/refs/Suspense/portals, template
  literals, dynamic style values.
- The generated Cargo project references `tardis-runtime` by absolute path; this
  is a development prototype.

## M5 — examples and sites

After the benchmark, build a library of real apps on the runtime, not toy
fixtures:

- Dashboard example done (`examples/dashboard`, capture committed).
- **VS Code-like editor**: shared Tardis/Electron UI at `examples/editor`
  (tree, tabs, syntax colors, minimap, edit/save, file ops). Generic typing is
  6.99 vs 4.72 ms. Shell parity: Tardis 374 ms/116 MB vs Electron 530 ms/481 MB;
  editor typing 9.50 vs 6.68 ms (`docs/BENCH-EDITOR.md`). Synthetic
  preedit/commit is tested; a real IBus/XIM engine is still a host gap.
- A broader examples set (file manager, terminal, chat, gallery); all four are done.
- **Docs website**: done at `examples/docs` (nav, filtering, code blocks,
  benchmark tables, prev/next).
- **Landing page**: done at `examples/landing` (hero, window mockup, benchmark
  bars, code sample, examples). The public surface now dogfoods the runtime.

## M6 — hardening

- Cross-platform packaging, signing, Gatekeeper/SmartScreen checks.
- Real-GPU measurements and a final compatibility table.
