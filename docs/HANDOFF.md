# Handoff — desktop runtime

**Entry point: [docs/CONTEXT.md](CONTEXT.md)** — self-contained state, commands,
fixture facts and next work.

## State

- Repo is **desktop-runtime-only.** Branch `main`, tree clean except the
  harness-managed `AGENTS.md` and `.agents/`.
- The TSX framework and its docs are frozen in `archive/`; CI does not build it.
- Active crates:
  - `native/crates/blitz-spike` — **primary M0**, real HTML/CSS through Blitz
    DOM (Stylo/Taffy/Parley), Vello CPU paint, winit window.
  - `native/crates/dom-spike` — hand-built reference and Chrome comparator.

## Verified now

- `cargo test --offline --workspace`: **34 passed, 1 ignored** (14 full-stack,
  11 reference, 9 runtime).
- `npm run build:node && npm run test:node`: **7 passed** (3 addon + 4 React).
- `node --test node/test/window.test.mjs` (with DISPLAY): **1 passed** —
  click state, controlled input and textarea typing, Ctrl+A, Shift+Arrow
  selection, and a Ctrl+C/Ctrl+V clipboard round-trip.
- `node --test node/test/desktop.test.mjs` (with DISPLAY): **6 passed** — the
  runner, Vite, dashboard, editor, docs and landing captures.
- `cargo clippy --offline --workspace --all-targets -- -D warnings`: clean.
- `cargo run -p blitz-spike -- all`: renders the eight real fixtures.
- `--window grid-basic` opens a real winit window (verified on Xvfb, forced X11);
  resize relayouts and the wheel scrolls the viewport.
- `--interactive interactive` opens the native Blitz shell window; pointer,
  checkbox toggling and typed input verified on Xvfb. IME needs a real WM/focus
  and is in TODO under **RUN ON HOST**.
- `node scripts/e2e/spike-fixtures.mjs`: reference pipeline **8/8** at 0.5 px.
- Release full-stack fixture: **0.01 s / 31.2 MB**, 17 MB binary.
- React 1k-row benchmark: **8.21 ms scroll (122 fps)**, 47.03 ms full update,
  **131.9 MB RSS** (`docs/BENCH-RENDER.md`). Desktop comparison on the same app:
  packaged Tardis **369 ms / 121.7 MB RSS** (89.3 MB PSS, 10.9 MB), AppImage
  **460 ms / 120.2 MB** (90.1 MB PSS), Tauri **516 ms / 334.7 MB** (212.6 MB
  PSS, 11.1 MB binary), Electron **450 ms / 497.0 MB** (225.0 MB PSS, 275 MB
  runtime) (`docs/BENCH-DESKTOP.md`). Typing: 6.99 vs 4.72 ms
  (`docs/BENCH-TYPING.md`). Scroll
  passes 60 fps; full update and RSS fail the stop rule. Node alone is 51 MB, so
  the 60 MB gate cannot be met with the Node host; this is an open product
  decision.
- GPU headless render (`--gpu-image grid-basic`): **0.59 s / 136 MB** with
  llvmpipe; GPU window presentation needs DRI3 and is still host-only.

## Not done yet

- Vello GPU **window surface** — headless GPU render works; Xvfb presentation
  needs DRI3.
- M1: a real IME engine host pass; input/selection/clipboard, file/data/HTTP
  images, placeholders and synthetic preedit/commit work.
- Dioxus Desktop/WebKit variant; the native variant is done.
- Compiler parity: fine-grained updates, array pop, source maps and npm
  imports.
- Keyed rows now move DOM nodes on reorder; focus/selection preservation across
  a reorder is not tested in a real window yet.
- M2 publish, M3 compatibility, M4 true cold boot.

## Session log

- M0 fixtures — done — ac3945c, 2cb8ba7 (grid, fixed, sticky, nested transforms,
  rotate hit; reference comparator).
- html5ever parse — done — 2884e62 (arena `TreeSink`; drops head/style).
- winit window — done — 55a1800 (softbuffer presents the same pixmap; Xvfb proof).
- Parley text — done — 62b8697 (bundled-only font collection, Swash glyphs, 8/8).
- Framework archived — done — `archive/` graveyard, desktop-only CI.
- Full-stack Blitz renderer — done — real fixture files, Stylo cascade, Vello CPU,
  winit; sticky patched; 10 tests, resize + wheel.
- Vello GPU headless — done — `--gpu-image` renders all fixtures through
  `anyrender_vello`; window presentation waits on DRI3.
- napi host — done — `renderHtml`/`renderHtmlGpu`, `NativeDocument` DOM ops.
- React reconciler — done — `@tardis/react` renders, commits updates and
  dispatches programmatic clicks through the native DOM; 3 Node tests.
- Native interactive window — done — `blitz-shell` + Vello CPU, real input.
- Native React window — done — `NativeWindow` thread bridge, click-driven state,
  controlled input and capture; Linux-only.
- Desktop runner — done — `bin/tardis.mjs`, `mount()`, screenshot smoke test.
- Vite dev loop — done — `--dev` loads TSX and re-renders on change; 2 smoke tests.
- Scaffold + pack — done — `create-tardis-desktop` and `tardis-pack`; a 10.9 MB
  tarball and a 10.9 MB AppImage run with system Node 20+ and OpenSSL 3.
- Cold artifact test — done — app files evicted; true cold boot still blocked.
- Keyed row state — done — `use_state_keyed` store, stable `key`/index keys and
  prune on unmount; verified with add/drop/reset rows and per-row counters.
- Keyed row effects — done — `use_effect_keyed` runs once per row and deps,
  prunes with the row; verified by a per-row `seen` flag.
- Conditional hooks — done — conditional children are built lazily; stateful
  components get a call-site key, so hiding a branch drops its state.
- Located diagnostics — done — TSX parse errors plus JSX, hook and effect errors
  report `line:column` through `Shared::error_at`; `tardis check` prefixes the
  file.
- Update benchmark — done — XTEST click-to-paint on the 1k list is **8.93 ms**
  median, 10.67 ms p95, inside a 60 Hz frame.
- Keyed DOM diffing — done — explicit keys move DOM nodes on reorder; index keys
  keep positional patching. Verified by a runtime node-identity test and the
  Flip fixture.
- Stateless keyed effects — done — stateless components with `useEffect` in
  lists/conditionals get per-row effects; verified by a `Ping` row fixture.
- Effect cleanup — done — returned cleanup arrows run before a deps-triggered
  rerun and on unmount; verified by the `Panel` fixture.
- Negative slice indexes — done — `slice(0, -1)`, `slice(-2)` and `slice()`
  follow JS semantics; verified by the slice fixture.
- Editor input — done — file-tree clicks, full-window EDIT, typing and SAVE
  verified with real XTEST; hit testing prefers the smallest React rect; clicks
  wake the Node event loop. Touch events map to pointer/click at scale 1.
- M5 dashboard — done — `examples/dashboard` with grid, table, filter state;
  capture in `docs/screenshots/dashboard.png`.
- M5 editor — done — shared `ui.tsx` runs on Tardis (Node `fs`) and Electron
  (IPC); both hosts render the tree, tabs, syntax colors, edit/save and file
  operations. Parity: Tardis 374 ms/116 MB, Electron 530 ms/481 MB; typing
  9.50 vs 6.68 ms. Electron create/save/delete was verified through real clicks.
  Captures: `docs/screenshots/editor.png`, `editor-electron.png`.
- M5 docs site — done — `examples/docs` with nav, filtering, code blocks,
  benchmark tables and prev/next; capture in `docs/screenshots/docs.png`.
- M5 landing page — done — `examples/landing` with hero, window mockup, benchmark
  bars, code sample and example cards; capture in `docs/screenshots/landing.png`.
- M5 terminal — done — simulated shell with tabs, spans, command state and a
  theme switch; capture in `docs/screenshots/terminal.png`.
- M5 file manager — done — real sample tree, breadcrumbs, list/grid, search and
  details; capture in `docs/screenshots/file-manager.png`.
- M5 chat — done — conversation switching, unread state, bubbles and composer;
  capture in `docs/screenshots/chat.png`.
- M5 gallery — done — real images via file://, filters, grid and lightbox;
  capture in `docs/screenshots/gallery.png`.
- Forms — done — placeholder paint through a clipped Parley overlay, covered
  by a fixture test.
- Network images — done — file/data/HTTP(S) through one provider, worker-thread
  fetch, winit redraw on arrival; HTTPS links system OpenSSL 3 and was verified
  against `httpbin.org`.
- Dioxus Native — done — same Blitz + Vello CPU 1k page at 48 MB RSS / 4.2 ms
  typing, compared with Tardis 121.7 MB / 6.99 ms and Electron 497 MB / 4.72 ms;
  see `docs/BENCH-DIOXUS.md`.
- Compiled task app — done — `examples/compiled-tasks` runs React TSX as a
  native binary with components, children, effects and state arrays; `tardis
  new` scaffolds an app and `tardis pack` ships a 9.5 MB tarball.
- Tardis Compiler — alpha — TSX subset → Rust → native binary; no Node. 1k page
  is **43.2 MB / 23 MB binary**; typing **4.51 ms**; ready **29.5 ms**. Counter, input, typing, components, children, conditional JSX/text, effects, state-array `.map` with index, spread/length/slice/filter, nested object fields,
  derived locals, component-scoped locals, `useMemo`, `tardis check` and 1k-list fixtures
  verified. See `docs/COMPILER.md`.

## Next three steps

1. Verify real IME composition on a host window manager.
2. Publish the scaffold, true cold boot, `.deb` packaging; the RPM is done.
3. The 1k performance/RSS decision and a GPU-host run.

Stop rule: 60 fps on a 1k-row list and under 60 MB RSS, or the HTML/CSS claim
comes out of the pitch for v1.
