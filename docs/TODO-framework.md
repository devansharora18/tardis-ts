# TODO

## RUN ON HOST

These need a real desktop session, credentials, or hardware this environment
does not have.

```sh
# macOS / Windows native window smoke (Linux is verified under Xvfb)
npm ci
npm run build
cargo build --release --manifest-path native/Cargo.toml
node dist/bin/tardis-ts.js run examples/native-counter/app.tsx
# verify: window opens, clicks/keys/IME work, resize/scale relayouts,
# and a screen reader reads the AccessKit tree

# Web in Safari and Firefox (Chrome 155 and jsdom are verified here)
node dist/bin/tardis-ts.js build examples/native-counter/app.tsx --target web
node dist/bin/tardis-ts.js preview
# open the URL, click Increment, Tab through controls, open a Dialog

# Platform binary smoke after the first publish
npm i @devansharora18/tardis-ts@alpha
npx tardis-ts screenshot examples/native-counter/app.tsx -o check.png
# must not require Rust or cargo
```

- Add `NPM_TOKEN` to repository secrets, configure macOS/Windows signing
  secrets (see [PACKAGING.md](PACKAGING.md)), tag `v*`, and verify the release
  workflow publishes all platform packages.
- Verify Gatekeeper/SmartScreen behavior on signed artifacts.
- Verify Retina and Windows display scaling (125/150/200%).
- Run axe and a screen-reader pass on the web host.

## Platforms

- **Mobile (iOS/Android)** — explicitly deferred. Needs a native view host,
  touch/IME, safe areas, and app packaging.
- **Windows arm64** — no platform package yet; x64 only.
- **Web** — Chrome and jsdom verified; add Safari/Firefox to a browser matrix.
- **Streaming SSR / data prefetch** — hydration adopts nodes, but there is no
  streaming renderer or server-bundle/prerender command.

## Renderer

- **GPU geometry/text** — the wgpu backend presents CPU-rasterized frames. A
  real GPU pipeline for rectangles, glyphs, and images is the next large step.
- **Pointer caret placement** — selection is keyboard-driven in `TextField`.
- **Touch scrolling** — touch maps to pointer events, but drag-to-scroll is not
  implemented.
- **Multiline ellipsis / measured ScrollView height** — single-line ellipsis and
  explicit content height exist.
- **Image formats** — native decodes PNG only; add JPEG/WebP/SVG and verify
  `fit: cover|contain|fill`.
- **Animations** — no transition/animation scheduler.
- **Portals** — dialogs are absolute overlays inside the root, not true portals.
- **Z-index/transforms/shadows** — not implemented.
- **Multiple windows** — one window per process.
- **Core panic boundary** — a Rust panic is not yet converted into a rejected
  patch + last-frame fallback.

## Applications

- **Editor** — replace the per-line highlighter with tree-sitter/LSP, and add
  find/replace, multi-cursor, undo, Git, and a terminal. Current UI: activity
  bar, explorer, tabs, breadcrumbs, command palette, minimap, status bar.
- **Spreadsheet** — direct in-cell typing, horizontal scrolling, scroll-to-active,
  and CSV import. Clipboard ranges, CSV export, undo/redo, formatting, sorting,
  and multiple sheets are implemented.
- **Word** — rich text, page breaks, comments, DOCX import/export. Markdown
  source, tables, margins, spacing, and export are implemented.
- **Slides** — transitions, animations, charts, and image placeholders.
- **Paint** — layers, shape tools, selection, and native file dialogs.
- **PDF** — a desktop build and native file dialogs (web-only today).
- **Weather / Chat** — streaming responses and retry/cancel controls.
- **Zed typing latency** — not measured; only startup, RSS, size, and features.

## Performance

- **Web full-list update** — Dioxus is ~1.54x faster on 10k mounted rows. Add a
  raw-text-node fast path and effect batching, then re-run
  `bench/web-frame/run.mjs`.
- **Virtualized spreadsheet** — measured a tie: Tardis 60.2 fps vs Dioxus
  60.3 fps on 100k rows. See [SHEETS.md](SHEETS.md).
- **Native frame comparison with Dioxus** — desktop paint timing is not exposed
  by Dioxus' webview.
- **Glyph atlas / shaped-buffer cache** — re-measure after the text fast path.

## Correctness

- **Web accessibility audit** — roles/ARIA exist for built-ins; run axe and fix
  custom-widget gaps.
- **Native screen-reader pass** — the AccessKit tree exists; verify VoiceOver,
  Narrator, and Orca output.
- **Layout parity** — audit box sizing, line heights, font metrics, and wrapping
  against a shared scene dump.
- **Form arrays/nested fields and schema adapters** — flat fields, async
  validation, and submit errors are implemented.

## Developer experience

- Hot reload with state preservation (current `dev` restarts the app).
- TSX source maps for browser and native bundles.
- `tardis inspect` to print the running scene tree.
- Playwright end-to-end tests for the web app in CI (the benchmark runner uses
  Playwright but is not a UI regression suite).
- Devtools time travel, owner/component view, and a network/resource panel.
- API reference generation from the TypeScript declarations (the site itself is
  already built in Tardis TS).
- Migration note from `.tardis` blueprints to TSX (v1 remains in git history).

## Known honest gaps in claims

- Line count is ~35k framework/examples/site/tests/docs/bench, not 40k. No
  padding is added.
- The office-grade UI pass is implemented; the capability gaps above remain and
  are not hidden behind the visual polish.
- The Dioxus web full-list benchmark is a measured loss, published in
  [BENCHMARKS.md](BENCHMARKS.md). The 100k virtualized sheet comparison is a tie,
  published in [SHEETS.md](SHEETS.md). The editor beats Zed on startup/memory/
  size and loses on features, published in [EDITORS.md](EDITORS.md).

## Examples UX pass

Shipped and verified: see [UX-AUDIT.md](UX-AUDIT.md). Every example runs with no
console errors, no horizontal overflow at 800×600, and no hit target under
22 px on the web host.

### Native-only limits

- The native host has no horizontal scrolling, so below roughly 1000×700 the
  sheet ribbon, the kanban columns and the paint canvas clip. The web host
  scrolls the ribbon and the board and scales the paint canvas.
- Word's page height and Paint's canvas scale read `window.innerWidth`, which
  the native host does not define; both fall back to a 1280×800 basis there.
- `zIndex` maps to CSS only, so the spreadsheet note that spills into empty
  cells is clipped on native.
- The native window keeps the OS arrow over every control; the web pointer,
  cell and text cursors have no native equivalent yet (needs a scene cursor
  style and a `winit::Window::set_cursor` call).

```sh
# Check the narrow-window behaviour on a real desktop session
cargo build --release --manifest-path native/Cargo.toml
node dist/bin/tardis-ts.js run examples/spreadsheet/app.tsx --width 800 --height 600
node dist/bin/tardis-ts.js run examples/kanban/app.tsx --width 800 --height 600
node dist/bin/tardis-ts.js run examples/paint/app.tsx --width 800 --height 600
# then the same three at --width 1440 --height 900
```

### Remaining example work

- Calendar month cells: overflow popover for the third event, click-through.
- PDF: rotate the preview itself; state the page scope of an annotation in the UI.
- Slides: edit title and body on the canvas; drag-reorder thumbnails.
- Paint: line, shape and fill tools; canvas resize.
- Image viewer: native file dialog (open is web-only today).
- Weather: cancel an in-flight request (Retry is implemented).
- Native screenshot parity for the eight examples changed in this pass.

## Routing and example structure

Shipped: `tardis-ts build --pages <dir>` builds every `<dir>/<route>/main.tsx` to
`<out>/<route>/`, the site uses it for sixteen live routes (`/code`, `/sheet`,
`/paint`, …), and `src/scene/router.ts` already provides `path()`, `navigate()`,
`back()`, `:param` and `*` matching plus guards.

### Not done

- **Examples are still single-file apps** (200–2,100 lines), except
  `examples/starter/` which is the reference structure. Migrate in this order,
  one example per commit, each verified with `npm run typecheck:apps`, the
  example's tests and its `/route` in the site:
  1. `calculator` (509) — done: `state.ts`, and one component per file
     (`keypad.tsx`, `card.tsx`, `history.tsx`), thin `app.tsx`.
  2. `contacts` (587) — `state.ts`, `parts.tsx` (List, Card, Editor).
  3. `chat` (730) — `api.ts` exists; add `state.ts`, `sidebar.tsx`,
     `transcript.tsx`, `composer.tsx`, `settings.tsx`.
  4. `kanban` (768) — `state.ts`, `board-header.tsx`, `column.tsx`, `card.tsx`, `inspector.tsx`.
  5. `forms` (801) — `state.ts` (form instance), `field.tsx`, `summary.tsx`.
  6. `calendar` (827) — `date.ts` exists; add `state.ts`, `parts.tsx`.
  7. `editor` (938) — `syntax.ts` exists; add `state.ts`, `parts.tsx`.
  8. `slides` (1165) — `state.ts`, `canvas.tsx`, `thumbnails.tsx`, `inspector.tsx`.
  9. `word` (1530) — `markdown.ts` exists; add `state.ts`, `parts.tsx`.
  10. `spreadsheet` (2106) — `formula.ts` exists; add `state.ts`, `parts.tsx`
      (Ribbon, Grid, FormulaBar, SheetTabs, Inspector).
  Keep `app.tsx` as the render entry: `test/examples/apps-web.test.ts` and the
  site routes import it, and the screen lives beside it.
- **No per-example dark mode.** `examples/shared/office.tsx` holds the palette as
  inline colour constants, so a toggle needs those to become a theme signal and
  every `office.*` read to go through it. The landing and docs already have a
  night palette to match.
- **Routes are separate documents**, so navigation is a full load; soft
  transitions, layouts per segment and prefetch are not implemented.
- **Filesystem dynamic routes** (`pages/[slug]/main.tsx`) are not mapped by the
  builder even though the router matches params.
- **Per-route metadata, a 404 page and per-route error boundaries** are absent.

## Pivot M0 — remaining, RUN ON HOST

The spike (`native/crates/dom-spike`) now passes all eight CSS fixtures at
Chrome parity, offline. html5ever parsing and a real winit window are done;
`node scripts/e2e/spike-fixtures.mjs` is the acceptance check.

What is left for M0, and where it must run:

```sh
# Stylo, Parley and Vello are not in the local registry cache.
cd native && cargo fetch
# then swap one stage at a time, keeping the fixture facts as the net:
cd native && cargo test --offline --workspace
node scripts/e2e/spike-fixtures.mjs

# 1. stylo: replace rule_for/class_rule with the real cascade.
# 2. parley: replace cosmic-text behind measure_text/paint.
# 3. vello: replace tiny-skia behind paint; keep a CPU fallback.

# Window smoke on a real desktop session (fixed 1280x800 in M0):
cd native && cargo run -p dom-spike -- --window grid
# verify: window maps, paints the grid, and closes on the window manager.
```

On this host the session compositor is Wayland; X11 capture needs
`WINIT_UNIX_BACKEND=x11` and an Xvfb. The `archive/` tree is a graveyard: do not
build it, fix it, or depend on it.

No npm install is needed at the root; the two fixture scripts use Node built-ins
and a globally installed Playwright.

## React-style authoring

- [x] `useState`, `useMemo`, `useEffect`, `useCallback`, `useRef`.
- [x] Callable/coercible state getters and recursive JSX unwrapping.
- [x] `render(<App />)`.
- [x] JSX-valued props stay static.
- [x] `examples/native-counter` and `examples/react-todo` converted to JSX +
  hooks and verified native/web.
- [ ] Convert the remaining examples from raw `jsx()` to JSX; do it app by app,
  keeping the native/web screenshots unchanged.
- [ ] Move the remaining office apps to the terminal shell only if their content
  suits a console; do not restyle forms/spreadsheet apps just for consistency.
- [ ] Add `useReducer`/`useContext` only when an example needs shared state.
- [ ] Keep the low-level `createSignal` API documented for library code.
