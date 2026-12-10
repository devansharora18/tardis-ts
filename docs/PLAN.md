# Plan — v2 TSX native rewrite

Status: v0 delivered 2026-11-26. Definition of done met: a TSX app compiles,
runs in QuickJS, lays out, rasterizes headlessly and in a window, and responds to
clicks; the old `.tardis` surface is gone; build, typecheck, and tests are clean.

## Delivered

1. **Signals with owner scope** — `createRoot`, `onCleanup`, effect disposal.
2. **TSX compiler** — TypeScript transformer; getters for dynamic props,
   dynamic children, fragments, events/key/ref unwrapped, whitespace rules.
3. **Scene runtime** — view/text/image/scroll/fragment nodes, typed styles,
   patch buffer, dynamic regions, keyed `key` capture (reuse deferred).
4. **Bundler** — esbuild plugin, IIFE output, scoped runtime alias.
5. **Rust core** — patch decode (atomic), taffy layout with fragment flattening,
   cosmic-text measurement/shaping with bundled fonts, tiny-skia raster/PNG,
   hit testing.
6. **QuickJS host** — `__tardis_ts_flush`/`__tardis_ts_event`, console shim.
7. **Native CLI** — headless PNG/scene dump/click, winit + softbuffer window.
8. **Node CLI** — init/build/run/dev/screenshot, entry resolution, binary lookup.
9. **Example + e2e** — counter app; compile → QuickJS → layout → click → assert
   `Count: 1`; PNGs verified.
10. **v1 removal** — lexer, parser, blueprint compiler, web runtime, SSR,
    testing helpers, 19 demos, docs site, VSCode grammar, bench.
11. **Docs** — README, TSX guide, architecture, protocol, decisions, ADR 0003.

## Deviations from the original plan

- The renderer is CPU tiny-skia, not wgpu. The renderer boundary is in place;
  wgpu is M7.
- Keyed list reuse is deferred. Dynamic arrays rebuild; `key` is captured for
  future reconciliation.
- The window is verified under Xvfb; pointer input is automated through the
  headless `--click` path rather than a GUI driver.
- The v1 docs site and demos were removed instead of ported. New docs are
  Markdown under `docs/`.

## Next

- M5: virtualized 10k-row list, frame timing, benchmark against a DOM baseline.
- M6: macOS/Windows builds, npm platform binary packages.
- M7: wgpu backend behind `paint.rs`.
- Then: keyboard/focus/IME, images, scroll painting, text clipping, HiDPI.

## Cross-platform follow-up (2026-11-26)

Targets: Linux, macOS, Windows, web. Mobile deferred.

1. **Web DOM host** — apply the patch stream to DOM, map styles to CSS, delegate
   pointer events, auto-install on `#app`, no-op without `document`.
2. **Web bundler** — `bundleApp({ target: 'web' })` with a browser IIFE and a
   generated `index.html` shell.
3. **CLI** — `build --target web`, `preview`, `dev --target web` (watch +
   rebuild + reload), cross-platform npm scripts.
4. **Package** — `./web` export, Rollup entry, types.
5. **Tests** — jsdom host tests, web bundle end-to-end (render + click),
   dev-server tests; native e2e keeps working with the web import.
6. **CI** — Linux/macOS/Windows matrix: typecheck, tests, build, cargo tests.
7. **Docs** — target matrix, web quick start, ADR 0004, TODO host checks.

## Cross-platform result

Delivered after the follow-up plan:

- Web DOM host (`src/web`), auto-installed on `#app`; no-op in QuickJS.
- `bundleApp({ target: 'web' })` with a generated `index.html` shell.
- CLI: `build --target web`, `dev --target web` (watch + rebuild + reload),
  `preview`; cross-platform npm scripts.
- `./web` package export and Rollup entry.
- jsdom host tests, web bundle end-to-end (render + click), static server tests.
- Chrome smoke check rendered the web build with the counter.
- CI matrix for Linux, macOS, and Windows.
- Docs: target matrix, TSX web notes, ADR 0004.

Deviations: web layout is CSS, so pixel parity with native is not guaranteed;
web SSR/hydration remains future work; mobile is deferred.

## M5 performance run (2026-11-27)

Milestone: measured native performance with a repeatable harness, then close the
known costs. No "better than Dioxus" claim without a fair head-to-head.

1. **Benchmark crate** — `native/crates/bench`: scenes of 100/1,000/10,000 rows;
   measure mount, single-text update, single-style update, relayout, and paint.
   JSON output; five runs; median and p95.
2. **Zero-clone patches** — validate style/text-only patches first, then apply in
   place. Structural patches keep the atomic clone path. Tests for atomicity.
3. **Incremental layout** — keep the taffy tree; on style/text-only patches call
   `set_style`/`mark_dirty`, then recompute. Rebuild only on structural changes.
4. **Text** — measurement cache keyed by (text, size, weight, max width); direct
   glyph mask blending into the target pixmap, no per-glyph `Pixmap`.
5. **Paint culling** — skip fully offscreen text/image nodes and contained views;
   record the viewport in `RenderOptions`.
6. **10k-row app** — benchmark the full TSX → QuickJS → patches → layout → paint
   path with a native `--bench` hook.
7. **Targets** — 10k-row single update p95 ≤ 16.6 ms; visible paint ≤ 8 ms;
   mount ≤ 500 ms. These are gates, not marketing numbers; publish actuals.
8. **Dioxus** — desktop startup/binary baseline where measurable; web blocked by
   missing wasm toolchain, log host commands. No claim without both sides.
9. **Tests/docs** — regression tests, benchmark report, README, TODO.

## M5 result (2026-11-27)

- Zero-clone style/text patches, persistent taffy tree, paint culling/clipping,
  direct glyph blending, and a virtual list are in.
- 1k update: 50.1 ms → 1.97 ms. 10k fully mounted update: 594.6 ms → 23.0 ms.
  10k paint: 150.0 ms → 1.87 ms. Virtualized 10k window: 0.55 ms update, 3.1 ms
  mount.
- Gate status: virtualized 10k passes the 16.6 ms frame budget; a fully mounted
  10k-node scene still takes 23 ms for one update and remains a stress case.
- Dioxus 0.6.3 desktop startup/binary baseline: Tardis 451 ms / 7.3 MB vs Dioxus
  625 ms / 8.7 MB (first paint, Xvfb, release). This is a startup/size win only;
  no frame-time head-to-head, and the web arm is blocked without
  wasm-bindgen/dx. No blanket "better than Dioxus" claim.

## Production input/a11y slice (2026-11-27)

1. **Semantic tags** — add `tag` to create ops; web maps intrinsic tags to
   `<button>`, `<h1>`, `<p>`, `<ul>`, `<li>`, `<label>`, `<strong>`, `<em>`,
   `<img>` (native ignores it). Tests assert real elements.
2. **A11y props** — `role`, `tabIndex`, and `aria-*` become an `a11y` patch op;
   web sets attributes; native stores them for a future accesskit tree. Reactive
   getters supported. Tests.
3. **Focus/blur** — pointer down fires `onPointerDown`, `onFocus`, and the
   previous node's `onBlur`; pointer up fires `onPointerUp` and the click.
4. **TextField** — controlled/uncontrolled single-line input with caret,
   arrows/Home/End/Backspace/Delete, printable keys, Enter ignored, and
   Ctrl/Cmd+C/X/V. `role="textbox"`, `aria-label`, `tabIndex=0`.
5. **Clipboard** — in-memory + `navigator.clipboard` on web; native host
   functions using `arboard` when a display is available.
6. **Example + docs + tests** — `examples/forms`, jsdom tests, native e2e still
   green. IME, selection, multiline, accesskit: TODO.

## Input/a11y slice result (2026-11-27)

- Semantic tags in create ops; web emits `<button>`, `<h1>`, `<p>`, `<ul>`,
  `<li>`, `<label>`, `<strong>`, `<em>`, `<img>`.
- `role`/`tabIndex`/`aria-*` via an `a11y` op; web attributes, native storage.
- Focus lifecycle: pointerdown/focus/blur/pointerup/click.
- `TextField` (single-line caret editing, clipboard) and `Checkbox`; native
  `arboard` + web `navigator.clipboard` bridges.
- Forms example renders natively; 82 JS / 11 Rust tests.
- Still deferred: selection, multiline, IME, native accesskit, form validation.

## Forms/resource result (2026-11-27)

- `createForm`: values, touched, errors, submitting, submitted, submit, reset,
  per-field bindings; errors after touch/submit.
- `FormField`: label + control + error/hint.
- `createResource`: loading/error/refetch; last request wins; owner disposal.
- Forms example uses validation and async submit.
- 88 JS / 11 Rust tests.
- Deferred: selection/multiline/IME, nested form arrays, abortable fetches,
  native accesskit.

## SSR/hydration result (2026-11-27)

- `renderToString` / `renderDocument` via a DOM-free StringHost.
- `hydrate` verified remount: staging render, text comparison, warning/onMismatch,
  listener/root move to the real container.
- Shared `web/style.ts` and `web/tags.ts` keep server and client markup aligned.
- `tardis-ts/ssr` subpath export and bundle.
- 93 JS / 11 Rust tests.
- Deferred: streaming, node adoption, data prefetch, server-bundle CLI.

## Renderer/tooling slice result (2026-11-27)

- `ScrollView`: wheel scrolling, clipping, indicator bar, controlled offsets.
- `Boundary`: render-time error fallback with reset; effect errors remain logged.
- HiDPI: logical layout + scaled raster/text/bounds; window scale/input handling;
  headless `--scale` (200×100 logical → 400×200 PNG verified).
- 12 Rust / 97 JS tests (full suite re-run below).
- Still open: wgpu, accesskit, draggable scrollbars, ellipsis, platform binaries,
  Dioxus frame benchmark, IME/selection.

## Input slice result (2026-11-27)

- Selection: shift+arrows/Home/End, Ctrl/Cmd+A, copy/cut selection, delete/replace
  selection, collapse on plain movement.
- Multiline: `multiline`/`rows`, per-line rendering, Enter newline,
  Ctrl/Cmd+Enter submit, vertical movement with goal column, per-line Home/End.
- Navigation: Alt+arrows by word, Ctrl/Cmd+Home/End document ends.
- Native: text-node backgrounds paint behind glyphs so selection is visible.
- 107 JS / 13 Rust tests. Still open: IME, pointer caret placement, focus tree.

## Focus/IME slice result (2026-11-27)

- Tab/Shift+Tab traverse scene tabbables in document order and skip disabled nodes.
- Web IME: hidden offscreen textarea focused with the scene field; composition
  preedit renders at the caret; commit inserts text. Tab is routed to scene focus.
- Native IME: winit IME enabled; preedit/commit/disabled map to `text` events.
- 110 JS / 13 Rust tests. Still open: native accesskit tree, pointer caret.

## Native accessibility slice result (2026-11-27)

- AccessKit adapter wired to winit; tree rebuilt on initial request, input, and
  accessibility actions.
- Scene -> AccessKit: roles (button/checkbox/textbox/heading/list/link/...),
  names, values, disabled state, physical-pixel bounds, focus.
- Actions: focus, default (click), set-value, replace-selected-text.
- Scene focus travels as a `focus` patch op; source tags now reach the core.
- 15 JS input tests, 14 core tests, 3 accesskit tests. Screen-reader verification
  on real hosts remains.

## Devtools/error slice result (2026-11-27)

- `tardis-ts/devtools`: toggleable overlay with scene tree, focus marker, patch
  frame log, node/op counters; subscribes through a patch listener.
- Boundary now routes effect errors from its subtree via an error context
  captured at effect creation and restored while effects run.
- 2 devtools tests, 5 boundary tests. Still open: time travel, ownership view.

## Scrollbar/ellipsis slice result (2026-11-27)

- Draggable scrollbar thumb with `role=scrollbar` and aria values; pointer move
  plumbing on web and native while the button is held.
- Native `textOverflow: 'ellipsis'` truncates the first line using measured glyph
  widths; web maps `text-overflow`.
- 117 JS / 15 Rust core tests. Still open: measured content height, multiline
  clamping, touch.

## Forms/data/input slice result (2026-11-27)

- `Select` combobox/listbox with keyboard navigation and disabled options.
- `RadioGroup` with roving tab stop, arrow/Home/End selection.
- `createForm.validateAsync`, `submitError`, `onSubmitError`, reset clearing.
- `createResource` accepts an AbortSignal and aborts on refetch/dispose.
- Windows fixes: CRLF JSX whitespace, file-URL bundle loading, targeted key
  activation; clippy `question_mark` cleanup.
- 126 JS / 18 Rust tests.

## SSR adoption slice result (2026-11-27)

- Web host `adopt` mode reuses server `[data-tardis-ts]` nodes structurally,
  remaps ids, patches in place, and prunes unclaimed nodes after first flush.
- `hydrate` no longer stages/remounts; it keeps node identity, warns on text
  mismatch, and clears stale markup when no server root exists.
- Router guards/redirects, cached lazy routes, scroll restoration, link roles.
- 10 router tests, 2 hydration tests.

## Dioxus web frame benchmark (2026-11-27)

- Built both apps to wasm/JS with wasm-bindgen and the Tardis web compiler.
- 10k mounted rows, all rows updated per frame, 120 frames, 3 alternating rounds.
- Result: Tardis 143.1 ms/frame (7.0 fps) vs Dioxus 93.2 ms/frame (10.7 fps).
  A measured Tardis loss; documented with causes and next steps.
- Startup/size still favors Tardis (451 ms/7.3 MB vs 625 ms/8.7 MB).

## Borders slice result (2026-11-27)

- Native `borderWidth`/`borderColor`/`borderRadius` draw an inset rounded stroke
  with clipping; web maps the same keys to CSS.
- 131 JS / 16 core / 3 accesskit tests.

## wgpu slice result (2026-11-27)

- Optional `wgpu` feature and `--backend wgpu`: CPU RGBA frame -> sRGB texture ->
  fullscreen triangle -> surface, FIFO vsync, resize/scale hooks.
- Verified under Xvfb with Mesa GL; Vulkan surface failure falls back to
  softbuffer instead of terminating.
- Release binaries build with `--features wgpu`; CI type-checks the feature.
- Still CPU rasterization: no GPU geometry/text pipeline.

## Dialog slice result (2026-11-27)

- `Dialog` with `role=dialog`, `aria-modal`, focus trap, Escape close, and focus
  restore. Buttons/anchors are tabbable by default in the scene order.
- 134 JS tests. Screen-reader modal verification still needs host testing.

## CI and mutation slice result (2026-11-27)

- GitHub Actions `ci` is green on ubuntu-latest, macos-latest, and
  windows-latest: typecheck, 138 JS tests, build, fmt, clippy (default and
  wgpu), Rust tests, release build, and native screenshot smoke.
- `createMutation` added with latest-call-wins state and AbortSignal.
- Platform binary resolver fixed for the installed scope layout.
- Remaining gaps are tracked in `docs/TODO.md`; none are padded.

## Platform matrix result (2026-11-27)

- Release workflow built all five targets: linux-x64, linux-arm64, darwin-x64,
  darwin-arm64, win32-x64. Artifacts contain `tardis-ts-<platform>-<arch>` with a
  14 MB wgpu-enabled binary and a valid package manifest.
- npm publish was skipped because this was a `workflow_dispatch` run, not a tag;
  publishing still requires `NPM_TOKEN` and signing secrets.

## Scaffolder, editor, and spreadsheet slice result (2026-11-27)

- `tardis-ts create` interactive prompts plus flags: platform, styling, template,
  package manager, install, git. Non-TTY defaults never install.
- Tailwind on web via `className`; `tardis-ts build --css` links the stylesheet.
- `examples/editor`: VS Code-style activity bar, explorer, tabs, breadcrumbs,
  command palette, minimap, status bar, and a per-line syntax tokenizer;
  native and web tests.
- `examples/spreadsheet`: 100k × 8 virtualized grid, formula bar, arithmetic and
  SUM/AVERAGE/MIN/MAX, formula tests; native screenshot.
- Zed 1.30.2: Tardis 410 ms / 45.5 MiB / 10.6 MB vs Zed 624 ms / 363 MiB /
  229 MB; feature table in `docs/EDITORS.md`.
- Dioxus 100k virtualized scroll: Tardis 60.2 fps (p95 17.5 ms) vs Dioxus
  60.3 fps (p95 17.0 ms); tie documented in `docs/SHEETS.md`.
- 156 JS / 21 Rust tests; benchmark harnesses in
  `bench/web-frame/dioxus-sheet` and `bench/sheet-frame`.

## Examples, docs site, React/Electron slice result (2026-11-27)

- 16 examples: 15 run native + web; the PDF editor is web-only. Shared UI/theme
  kit; each app builds in `test/examples/build.test.ts`.
- Native host now exposes `localStorage` (JSON file) and `fetch` (ureq) with a
  QuickJS job-queue drain, so desktop API and persistence examples work.
- Data-URL PNG decoding in the native renderer; local pointer coordinates.
- Documentation site generated from the real `docs/*.md` (17 sections) with
  search, sidebar, TOC, prev/next, tables, and code blocks.
- Cobalt landing page built with Tardis TS: asymmetric hero, ledger, full-bleed
  band, diptych, example grid, benchmark table, colophon.
- React 18 frame benchmark: Tardis 8.3 fps vs Dioxus 12.3 vs React 6.0 vs React
  in Electron 4.1. Electron startup 605 ms, RSS 1.7 GB, dist 263 MB.
- Agent skill expanded into 8 reference documents.
- 17 example build tests; 158+ JS tests.

## Office UI pass result (2026-11-27)

- Shared `examples/shared/office.tsx`: title bar, tabs, ribbon, toolbar, status
  bar, drawn icon set, per-app accents, themeable form fields.
- Rebuilt all 16 examples around it. The editor keeps its dark shell by design.
- Spreadsheet: ranges, formats, fills, number formats, undo/redo, sort,
  duplicate removal, sheets, save/open, CSV.
- Word: rich page, ruler, navigation, tables, margins/spacing.
- Slides: four themes, thumbnails, inspector, speaker notes, presenter.
- Utility suite: calendar (month/agenda), contacts, board, chat, calculator,
  weather, photos, forms, directory, counter, PDF.
- Framework fixes found by running: web border-style, pointer-down ordering,
  TextField untracked initial value, native final-glyph wrapping epsilon,
  serif font bundling, `draggable` attribute, favicon shell.
- 204 JS tests; web/native screenshot matrices at 1280×800; Playwright office
  interactions pass for 14 apps.

## Pivot M0 fixture completion (2026-12-06)

The hand-written CSS subset stays until Stylo is fetchable. Each step is one
commit, verified by `cargo test -p dom-spike`, the workspace gates and a PNG.

1. Move the spike to the Chrome viewport (1280x800), give classed elements real
   view boxes with text children, record class/background on each box, and add
   page constants for the eight fixtures.
2. Grid: map `display: grid`, `grid-template-columns`, `grid-auto-rows`, `gap`
   and `grid-column: span 2` onto Taffy; assert the 1280px facts for
   `grid-basic` and `grid-span`.
3. Sticky: add a headless scroll offset and scroll-container pass; clamp sticky
   boxes to the scrollport. Assert `barTop = 0` for `sticky-top` (window 200) and
   `sticky-in-transform` (scroller 120).
4. Transforms: replace `dx/dy` paint offsets with a 2D affine stack (translate,
   rotate, scale, transform-origin). Assert nested scale facts and expose
   `hit_test` so the rotated centre returns `.tile`.
5. Screenshots for every fixture plus CONTEXT/HANDOFF updates.

Blocked here: html5ever `TreeSink` plus Stylo (network) and Vello (network).
`docs/TODO.md` keeps the exact host commands.

Status (2026-12-06): steps 1–5 are done — `ac3945c` (spike), `2cb8ba7`
(Chrome-report comparator). All eight fixtures pass at 0.5 px and `-- all`
writes a PNG per fixture. The remaining M0 work is the parser/cascade/paint swap
and the window host, tracked under **Pivot M0 — remaining, RUN ON HOST** in
TODO.md.

## React-style authoring (2026-12-07)

1. **Hooks** — `useState`, `useMemo`, `useEffect`, `useCallback`, `useRef` over
   the signal graph. Done.
2. **Getter coercion** — callable state getters with `valueOf`/
   `Symbol.toPrimitive`; JSX unwraps getters recursively. Done.
3. **Render surface** — `render(<App />)` and `render(() => <App />)`. Done.
4. **Compiler** — JSX-valued props stay static; conditional/array expressions
   still become getters. Done.
5. **Starter** — `examples/native-counter` is JSX + hooks and verified in the
   native QuickJS bundle and the web DOM host. `examples/react-todo` adds a
   controlled field and a derived list. Both use the terminal example shell.
   Done.
6. **Docs** — README quick start, TSX guide, API reference and ADR 0006. Done.
7. **Remaining** — migrate the other raw `jsx()` examples incrementally; add
   `useReducer`/`useContext` only when an app needs them.

## Stage 2 — React reference parity loop (2026-12-07)

The Tardis todo is now checked against a real React 18 app, not against a
screenshot or memory.

1. Build `examples/react-todo-reference` with React + ReactDOM and the same
   800×600 monochrome layout. Verify add, toggle, filter, delete, and typing.
2. Port the exact markup, tokens, and dimensions to `examples/react-todo`.
3. Add `scripts/build-react-todo.mjs` (esbuild) and `scripts/parity-todo.py`
   (Playwright). The scenario is: initial, filter open, toggle first open row,
   filter done, add `write the parity report`, delete it, filter all.
4. Compare per-step state vectors, anchored geometry, normalized text, and
   screenshots using the formulas in `DECISIONS.md`.
5. Fix every framework difference at its root; rerun the full suite after each.
6. Record the final report in `docs/parity/todo.md`, update README/EXAMPLES, and
   keep the harness runnable with `npm run parity:todo`.

### Stage 2 result

The todo now passes the React reference:

- Behaviour: all 11 scenario steps equal, including delete-all, empty state,
  re-add and 100% completion.
- Web geometry: max Δxy **0.02px**, max Δwh **0.02px**, MAE **0.00px**.
- Web screenshot mismatch: **0.06%** (limit 1%).
- Native text: max delta **2.00px** (limit 2px).
- Native screenshot mismatch: **1.94%** (limit 3%).

The diff changed the framework, not just the app:

1. Layout measurement now resolves inherited font styles; the caret no longer
   drifts from the painted glyphs (`a3c0d19`).
2. Text defaults follow the CSS normal line height (~1.14), so spans no longer
   get a 22px box in a 10px label.
3. Native borders consume layout space, matching `box-sizing: border-box`.
4. `flexBasis` is supported and the queue panel uses `flex-basis: 0`; sidebars
   keep 166/186 and the queue fills 408.
5. Text stretch walks past dynamic fragments to the real flex parent, so footer
   text no longer stretches to the footer height.
6. `TextField` accepts an `id`; the todo uses deterministic ids (`4`, `5`, …)
   instead of `Date.now()`.
7. The percentage and Add button no longer shrink, which stopped `33%` wrapping
   `%` onto a second line.
8. The web shell centers a fixed 800×600 root at 1440×900; full-window apps are
   unaffected. The parity harness asserts the center.

The native window was also exercised with real XTEST clicks: filter, toggle,
delete and Add all mutate the same state as React.

## Stage 3 — Paint (2026-12-07)

Paint is the next app. The user will name the other four later.

1. Build `examples/react-paint-reference` with React 18, the shared CPU paint
   engine, the same 800×600 monochrome shell, and the same anchors as the todo.
2. Verify the oracle with Playwright: initial, stroke, undo, redo, erase, clear.
3. Port `examples/paint` to the same markup and styles; keep
   `lib/engine.ts` and `lib/png.ts` shared, and split components/pages/lib.
4. Add `scripts/parity-paint.py`: state vectors, geometry, image hashes,
   screenshots, native initial layout, and a native dot click.
5. Fix framework differences at the root, add regression tests, and update the
   screenshots and docs.
6. Run the full suite, typecheck, build, clippy/fmt, and `npm run parity:paint`.

### Stage 3 result

Paint passes the React reference:

- Behaviour: 9 states equal; downloaded PNG bytes equal.
- Web geometry: **0.00 px** max; screenshots **0.01%** at initial, stroke, erase and final.
- Native dot click: **1 undo**, status `Stroke saved`; native screenshot **1.17%**.
- Native text position: max **3 px** (line-box rounding); 1440×900 centering passes.

Framework fixes from Paint:

1. Native PNG images now paint at their layout offset. `draw_pixmap` translated
   the pattern but not the destination bounds, so images rendered above their
   boxes.
2. JSX components accept `key` in the TypeScript surface.
3. Component scalar props inside dynamic maps are unwrapped with `read`; the
   same rule now covers color/size values and toolbar state.
4. TextField and shell toolbar support lets the fixed 800×600 paint frame share
   the todo shell.
5. Native drags push raw RGBA through `setImagePixels`; web throttles full PNG
   encodes to 16 ms. No preview, no blur, and a 600-move drag finishes with the
   window alive. Native button events now include local coordinates.

### Stage 3 responsive pass

Paint fills the window and reflows; Todo stays fixed. `useViewport()` is shared
by the native `Resized`/`ScaleFactorChanged` events and the web `resize` event.
Paint uses a 1920×1080 document surface from startup, so fullscreen downscales
rather than enlarges. The frame is fill-mode (`flexGrow` + `alignSelf: stretch`)
and live native resize is verified at 800×600 → 1200×800. Both the React
reference and Tardis fill the viewport.

## Spreadsheet end-to-end result (2026-12-09)

The spreadsheet keeps the shared office shell and now fills the window at
1440×900, 1280×800, 1000×700, and 800×600. The ribbon wraps to two rows below
1180 px, ten columns share the grid width, and the status bar is never clipped.
The active cell scrolls into view after PageDown/PageUp and arrow navigation.

`npm run e2e:sheet` drives 307 checks in headless Chromium, covering seed
formulas, in-cell and formula-bar editing, double-click, Tab/Shift+Tab,
formatting, number formats, fills, range statistics, AutoSum/AVERAGE/MIN/MAX/
COUNT, show-formulas, sort A→Z/Z→A with relative formulas, duplicate removal,
copy/cut/paste, undo/redo from buttons and shortcuts, sheet add/switch/delete,
save/open persistence, CSV download, print, view toggles, every ribbon tab,
scroll virtualization, and responsive layouts. Drag selection coalesces to one
update per animation frame and repaints only when the pointer enters a new
cell; all active ribbon tabs use the same accent tint and border.

Framework fixes from the spreadsheet:

1. Web style mapping now emits `font-style`; italic cell text previously stayed
   upright because the property was dropped.
2. The web host and native window dispatch real double-click events, and the
   runtime exposes `getNode()` so drag handlers can resolve their target cell.
3. TextField accepts an `onTab` hook; a focused field can commit instead of
   losing focus to the next control.
4. `OfficeApp` accepts `fill`, `height`, and an app-level `onKeyDown`, keeping
   Ctrl/Cmd shortcuts alive while a ribbon button is focused.

The example now follows the Paint tree: `app.tsx` mounts
`pages/sheet/main.tsx`, UI lives in `components/` and `components/ribbons/`,
and pure/state code lives in `lib/` (`model`, `state`, `actions`, `keyboard`,
`format`, `formula`, `bench`). `lib/store.ts` is only a barrel.

Screenshots and the check table are in `docs/e2e/spreadsheet.md`.

## Word end-to-end result (2026-12-09)

Word is now a direct rich-text editor instead of a markdown reading/source
split. The web page is a real contenteditable surface mounted in the scene page
host; clicking the page edits it immediately. Desktop runs the same web bundle
in a system WebView, so the same caret, selection, inline marks, and tables are
available there. The native `--native` fallback uses a block editor where
paragraphs, headings, lists, quotes, and code are live fields with the same
ribbon controls applied to the active block. The ribbon controls font family,
font size, text color, bold, italic, underline, alignment, bullets, numbering,
quotes, built-in styles, undo/redo, and clear formatting. Tables, links, code
blocks, dividers, and paste insert at the caret. Documents persist HTML plus a
markdown projection for counts, export, and persistence.

The page fills the window at 1440×900, 1280×800, 1000×700, and 800×600. Home
wraps below 1180 px; other tabs stay one row. Navigation is full-width below
1000 px. The status bar is always visible.

`npm run e2e:word` drives 187 checks in headless Chromium covering direct
editing, undo/redo, selected-text formatting, font family/size/color,
alignment, lists, title styles, clear formatting, insertions, margins, spacing,
ruler, navigation, search, review stats, view modes, save/print/copy/export/
paste, reload persistence, ribbon tabs, and responsive layouts.

The example follows the Paint/Sheet tree: `pages/word/main.tsx`,
`components/` plus `components/ribbons/`, and `lib/{model,blocks,state,actions,
rich,html,page,markdown}.ts`. The `lib/store.ts` barrel is the component-facing
import.

## TSX tag consistency (2026-12-09)

Word and Sheet were converted from hand-written `jsx('div', …)` calls to JSX
tags. All their components, pages, and ribbons now read like Paint/Todo:
`<div>`, `<Ribbon>`, `<TextField>`, `.map()` children, and conditional
children. No `jsx()` call remains in either example.

Shared office components accept getter props from the compiler:
`examples/shared/read.ts` unwraps `accent`, `tabs`, labels, widths, and sizes;
`RibbonGroup` and `ScrollView` accept one child or an array. Expression children
are written directly (`{status()}`, `{open ? <Pane/> : null}`) because the
compiler already creates the dynamic region.

## Word desktop parity (2026-12-09)

Desktop Word is now the web app in a native WebView, not a second editor.
`tardis-ts run examples/word/app.tsx` reads `examples/word/tardis.json`, builds
the web bundle, serves it locally, and opens 1440×900 in WebKit. Clicking places
the real DOM caret; typing, selection, fonts, inline marks, tables, navigation,
and persistence match the browser because they are the same code path.

The native binary gained an opt-in `webview` feature (`wry` + `tao`) and a
`--webview <url>` mode; `--features` reports whether a build can host one. The
CLI gained `tardis.json` support, `--webview`/`--native` overrides, and a
webview dev loop that reloads the page when the bundle rebuilds. `--native`
still opens the block editor, which remains block-level and read-only for
tables.

## Native rich-text engine (2026-12-09)

The engine starts at the scene layer: `NodeKind::RichText`, a `runs` patch op,
and a JS `RichRun[]` model. Layout shapes all runs in one cosmic-text buffer, so
a bold word or colored phrase wraps as part of the paragraph instead of as a
separate flex item. Paint maps each glyph's byte range to its run for color and
underline. The web and SSR hosts render the same runs as spans.

The editable controller is in place. `RichTextEditor` owns run edits, click and
drag offsets, selection/caret state, arrows, Home/End, Backspace/Delete,
Enter split, Backspace-at-start merge, Ctrl+A/Z/Y/C/X/V, and IME commits. The
core paints selection and caret from UTF-16 offsets and exposes text queries for
vertical moves and line edges. Word's native `BlockEditor` uses one editor per
block, maps inline marks through `RichRun`, and routes the ribbon to the
selection or the next typing style. `examples/word/tardis.json` now selects the
native host; `--webview` remains the browser fallback.

Known native limits: selection is per block, table cells are read-only, the
clipboard is plain text, and IME composition has no preedit overlay. These are
tracked in `docs/TODO.md`.

## 2026-12-11 — docs reference completion

1. Rewrite `gen-api.ts` to read members, parameters, defaults, and return types from
   the type checker. Drop placeholder examples; keep examples that a note provides.
2. Generate the component prop tables from the props interfaces, merging curated
   meanings and defaults where they already exist.
3. Add pages for images and canvas, anchors, clipboard, viewport, custom hosts, and
   compiler options.
4. Group API pages by entry point and add an API index with the version.
5. Build every complete docs snippet for web and native in `docs:check`.
6. Run `build-recipes.mjs` from `docs:check` so recipe pages cannot drift.

Acceptance: `npm run docs:check` passes; no API page contains the boilerplate
sentence; every interface page lists its members; `npm test` and `typecheck` pass.
