# Decisions

## 2026-12-07 — one working branch

`main` is the only branch for active work. The restored TSX framework was
fast-forwarded from `tsx-framework`; `archive/desktop-runtime` keeps the previous
React/Electron runtime. No work continues on `tsx-framework`.

## 2026-12-07 — React is the oracle, Tardis is the port

The React app is built first and is the behavioral and visual reference. The
Tardis app is changed to match it, not the other way around. Both use the same
inline style values, the same 800×600 canvas, the same visible strings, and the
same DOM anchors (`id` attributes).

The comparison is React DOM in Chromium against Tardis web in the same Chromium.
Tardis native is checked against the same reference with the headless dump and a
screenshot; native is reported separately because it uses taffy/cosmic-text.

## 2026-12-07 — parity formulas

For each anchored box `i` with React rect `R_i` and Tardis rect `T_i`:

```
Δx_i = |R_i.x - T_i.x|      Δy_i = |R_i.y - T_i.y|
Δw_i = |R_i.width - T_i.width|
Δh_i = |R_i.height - T_i.height|
MAE  = (Δx_i + Δy_i + Δw_i + Δh_i) / (4n) summed over all anchors
```

Pass conditions:

- `max(Δx_i, Δy_i) ≤ 1.0 px`
- `max(Δw_i, Δh_i) ≤ 1.0 px`
- `MAE ≤ 0.5 px`

Text is normalized with `\s+ → " "` and trimmed. Every task string and every
summary string must be equal after normalization.

The web shell centers a fixed 800×600 root in a 1440×900 viewport. The parity
harness asserts both the React reference and the Tardis shell land at
`(320, 150)` with size `(800, 600)`.

Keyboard parity has two checks: the Tab focus order must be identical (the
Tardis hidden IME textarea counts as the focused field), and Enter/Space must
produce the same state vector as a pointer click.

Behaviour is a vector after each action:

```
S_k = [shown, done, open, total, percent, active_filter, draft_length]
```

Pass if `S_k(react) == S_k(tardis)` for every step `k`.

Screenshot mismatch:

```
pixel differs when |Δr| + |Δg| + |Δb| > 24
mismatch = differing pixels / (800 × 600)
```

Pass if `mismatch ≤ 0.01` (1%). Antialiasing is expected; a moved box or wrong
glyph is not.

Native text boxes use the same anchors but a **2.0 px** ceiling per edge because
cosmic-text and Chromium round font metrics differently. Native screenshots use
a **3.0%** mismatch ceiling: the two rasterizers antialias glyphs differently
even when every box matches.

## 2026-12-07 — native verification

Native checks use `tardis-ts-native --headless --dump` for rects/text and
`--click` for behaviour. A native screenshot is compared to the web screenshot
with the same pixel formula, but reported as a separate line so a native-only
layout defect is not hidden by a passing web comparison.

## 2026-12-07 — dependencies

The React reference needs `@types/react` and `@types/react-dom` as dev
dependencies. It is bundled with the existing esbuild dependency; no Vite or
second bundler is added. Playwright is already installed locally for the
harness; it stays out of `npm test` so CI does not need browser downloads.

## 2026-12-07 — Paint is the active example

Paint is the active app. The user will name the remaining four examples later;
this branch does not lock that list. Each chosen app gets a real React 18
reference and a parity harness before it is called done.

Paint is the second app after Todo. It is rebuilt at 800×600 in the monochrome
shell so it fits the native default window, centers in the web shell, and shares
the starter’s visual language. The React reference and the Tardis port both use
`examples/paint/lib/engine.ts` and `examples/paint/lib/png.ts`, so a stroke
produces the same RGBA surface and PNG bytes.

Both apps use the same tree: `app.tsx` is the `/` entry, `pages/paint/main.tsx`
is the page, `components/` has one component per file, and `lib/` holds pure
logic. The React reference mirrors it under
`examples/react-paint-reference/`.

Paint parity adds two checks to the todo formula:

```
state_k = [status, undo, redo, tool, size, color, history, imageHash]
```

`imageHash` is FNV-1a over the base64 PNG data URL; it must match exactly after
each stroke, undo, redo, erase and clear. The downloaded PNG bytes must also be
equal. Screenshot thresholds stay at 1% web and 3% native. Native text position
uses a 3 px ceiling; native text width is not compared because the native node
exposes its stretched layout box, not glyph advance.

## 2026-12-08 — native paint uses raw pixels

QuickJS takes ~930 ms to encode the full 760×500 surface as a level-6 PNG, so
PNG updates cannot drive live painting. The native host now exposes
`__tardis_ts_image(id, width, height, rgba)` and the scene API
`setImagePixels(node, width, height, rgba)`. Paint pushes the full RGBA surface
on every move. Native draws it directly; web renders the `canvas` tag and
writes the pixels with `ImageData`. No PNG encode or preview is used during a
drag, so strokes stay full-resolution and curved on both hosts.

A 600-move drag is the stress case: it must finish with one undo entry and keep
the window alive. Native button/pointer events now always carry local
coordinates; a click starts exactly under the cursor instead of offset by the
window origin.

## 2026-12-08 — responsive Paint

Paint fills the window and reflows on resize. Todo stays a fixed 800×600 canvas.
The scene runtime now exposes `useViewport()` (`width`/`height` getters). Native
`Resized`/`ScaleFactorChanged` and web `resize` dispatch `{type:'viewport'}`;
the hook drives canvas scaling. The fill-mode frame itself uses
`flexGrow: 1` + `alignSelf: stretch`, so the engine root resize reflows it even
before a JS style patch lands.

Paint uses a fixed **1920×1080** document surface from startup, so fullscreen
never upscales strokes. The initial image is a 1×1 blank data URL; the first
stroke paints the full surface raw/full. Scale is derived from the live
viewport:

```
stageW = viewport.width  - 264
stageH = viewport.height - 153
scale  = max(0.1, min((stageW - 2) / 1920, (stageH - 2) / 1080))
```

At 800×600 the canvas displays 534×300 (downsampled), not upscaled. The React
reference uses the same surface and formula; the Paint parity check asserts a
1440×900 fill.

## 2026-12-09 — spreadsheet fills the window

`OfficeApp` gains `fill` and `height`; the spreadsheet passes `useViewport()`
height, so the shared shell, grid, tabs, and status bar all stay inside the
viewport. Grid height is derived from the real chrome:

```
gridHeight = viewport.height
  - 116                       // title 32 + tabs 31 + sheet tabs 28 + borders 2 + status 23
  - ribbonHeight(width)       // 82, or 164 when the ribbon wraps
  - (formulaBar ? 35 : 0)
  - (headings ? 26 : 0)
```

The ribbon is one 82 px row at 1180 px and above, and two wrapped rows below
that; every group stays reachable instead of clipping the right-hand commands.
Ten columns share the grid width:

```
cellWidth = max(56, (viewport.width - 14 - (headings ? 46 : 0)) / 10)
```

Double-click editing uses a real `dblclick` scene event (web DOM plus native
mouse tracking). Tab handling moved to an `onTab` hook so a field can commit
instead of losing focus. App-level Ctrl/Cmd shortcuts live on the `OfficeApp`
root, so undo still works after clicking a ribbon command, and arrows or
typing fall back to the grid once a non-text control has focus. Drag selection
resolves the pointer's target node through `getNode()` rather than re-reading
the pressed cell. Repainting a cell inside the same cell is a no-op, and drag
moves coalesce to one selection update per animation frame (synchronous on
hosts without `requestAnimationFrame`), so 120 Hz input cannot build a queue.

Ribbon tabs share one selected style: accent tint fill, accent border, accent
dark label, and 600 weight. File no longer fills solid green while the other
tabs only change their border.

Cell text is `user-select: none`, so a pointer drag paints the selection
rectangle instead of a browser text selection. Text fields keep
`user-select: text` through the web base styles.

`npm run e2e:sheet` drives 307 checks in headless Chromium: seed formulas,
editing, formatting, aggregates, sort/dedupe, clipboard, undo/redo, sheets,
save/open persistence, CSV download, view toggles, ribbon tabs, scroll
virtualization, and 1440/1280/1000/800 layouts. Reports and screenshots land in
`docs/e2e/`.

## 2026-12-09 — sheet follows the paint tree

`examples/spreadsheet` no longer keeps the workbook in one 2,298-line
`app.tsx`. The entry only mounts `pages/sheet/main.tsx`; components live under
`components/` with one file per surface and one file per ribbon; `lib/` holds
the pure model, formula, formatting, and benchmark plus the signal store.

The store is split by responsibility: `state.ts` owns signals and derived
values, `actions.ts` owns every mutation (edit, format, sort, sheets,
persistence, CSV), and `keyboard.ts` owns shortcut routing. `store.ts` is a
barrel so components keep one import path without a 900-line module.

Formula logic moved to `lib/formula.ts`; tests import the new path. The E2E
harness and the native entry still target `examples/spreadsheet/app.tsx`.

## 2026-12-09 — word is a rich editor

`examples/word` uses `pages/word/main.tsx`, one component per file plus
`components/ribbons/`, and `lib/{model,state,actions,rich,html,inline,page,
markdown}.ts` with a `store.ts` barrel. `lib/markdown.ts` moved from the example
root; tests import the new path.

Word fills the viewport. At 800 px only Home needs the wrapped 164 px ribbon;
the other tabs stay one row. The navigation pane is full-width below 1000 px
and starts collapsed there. There is no reading/source split: the page itself
is always editable.

On web, `RichEditor` mounts a real `contenteditable` page inside the scene page
host. The document persists both the editor HTML (rich fidelity) and a markdown
projection. Toolbar commands restore the last editor selection before applying
`execCommand`, then wrap the selection in styled spans for family, size, color,
and highlight. Font tags are normalized to spans. Table, code, and divider
insertion place block nodes after the current block instead of relying on
`insertHTML` inside a paragraph.

Native uses `BlockEditor`: every paragraph, heading, list item, quote, and code
block is a live `TextField`, while tables and rules render beside them. Clicking
a field sets `activeBlock`; the ribbon writes a `BlockStyle` (family, size,
color, marks, alignment) and persists regenerated markdown and HTML. The same
`rich.ts` commands route to selection editing on web and block formatting on
native. Native text now bundles italic faces and maps Georgia/Serif,
Courier New/Mono, and Arial/Sans to the bundled families.

The page is 700 px wide with a 64 px default margin. Margins, line spacing,
ruler, navigation, focus mode, document search, creation, deletion, `.doc`
export, print, clipboard, and local persistence all operate on the page.

`npm run e2e:word` drives 187 checks in Chromium: direct typing and undo/redo,
selected-text bold/italic/underline, font family, font size, text color,
alignment, bullets, title styles, clear formatting, table/link/code/divider
insertion, layout controls, navigation, search, review stats, view modes, file
actions, persistence, ribbon tabs, and 800/1000/1280/1440 layouts. Desktop now
hosts the same editor in a WebView; the 800×600 block editor remains a
`--native` fallback.

The ScrollView scrollbar sits in a full-width absolute row that is
`pointer-events: none`; only the thumb accepts input. Native hit testing honours
`pointerEvents`, so the row cannot steal page or link clicks. The thumb is
right-aligned by flex instead of a bare `right` inset, which native taffy
treated as `left: 0`.

## 2026-12-09 — office examples use TSX tags

Word and Sheet components are written with JSX tags (`<div>`, `<Ribbon>`,
`<TextField>`), matching Paint and Todo. No `jsx('div', …)` calls remain in
those examples. The compiler still emits `jsx()` internally.

Braced component props become getters (`<Ribbon accent={ACCENT}>` passes
`() => ACCENT`), so shared office components unwrap value props with the
`examples/shared/read.ts` helper. `RibbonGroup` and `ScrollView` accept one
child or an array, so React-style composition does not need `children={[…]}`.
Event props and arrow callbacks stay functions. Complex reactive regions are
written as expression children (`{cond ? <A/> : null}`) rather than wrapping
`dynamic()` again; the compiler already turns each expression child into a
dynamic region.

## 2026-12-09 — Word desktop runs the web build in a system WebView

The native scene renderer has no `contenteditable` equivalent. `TextField`
edits one block at a time, so desktop Word could not match web caret placement,
drag selection, inline marks, mixed formatting inside a paragraph, or editable
tables. More block-editor work would still not close that gap.

`examples/word/tardis.json` sets `"desktop": "webview"`. `tardis-ts run` then
builds the web bundle, serves it on `127.0.0.1:4174`, and opens it in a
`wry`/WebKit window at the configured 1440×900. Desktop and web now run the
same DOM, the same `RichEditor`, and the same persistence code. The window uses
physical pixels so GTK's Xft DPI cannot make the page larger than the window.

The `webview` Cargo feature is opt-in: CI and the default native build do not
need GTK/WebKit development packages. Release builds and
`npm run build:native:webview` enable it. The `BlockEditor` stays reachable with
`--native` as a fallback, not as a parity claim. This is an example-level host;
other examples keep the native renderer, so ADR 0005's framework strategy is
unchanged.

## 2026-12-09 — native rich-text engine is the Word path

The WebView entry above was a stopgap. Word should run on the native renderer,
so the gap that forced the WebView is now an engine milestone: ADR 0008.
`RichText` carries inline runs through a `runs` patch op, shapes the whole
paragraph once with per-run `cosmic-text` attributes, and paints each glyph with
its run's color. The WebView remains the interim default until the editable
controller and Word integration reach parity; it is no longer the design target.

## 2026-12-09 — native Word editor is the default

The native engine reached the editor milestone: inline runs render in one shaped
paragraph, click and drag map to UTF-16 offsets, the Rust core paints selection
and caret, and `RichTextEditor` handles typing, arrows, Home/End,
Backspace/Delete, Enter split, Backspace-at-start merge, Ctrl+A/Z/Y/C/X/V, and
IME commits. Word's `BlockEditor` uses it per block and routes the ribbon to
`nativeApply` or `formatBlockCommand`.

`examples/word/tardis.json` now selects `"desktop": "native"`. `--webview`
still opens the browser bundle for comparison/fallback, and the `webview` Cargo
feature remains opt-in. Native limits are documented rather than hidden:
selection is per block, table cells are read-only, clipboard text is plain, and
IME has no preedit overlay.

## 2026-12-11 — generated API reference

- API pages are generated from the TypeScript checker, not from the signature text.
  Parameters, defaults, members, and return types come from the declarations.
- Examples are emitted only when a note provides one. A missing example is better
  than a placeholder that does not compile.
- `read` stays internal. The docs tell users to pass a `MaybeGetter<T>` getter.
- `Style` stays `Record<string, unknown>`. The style reference lists the keys both
  hosts map and states that unknown keys are ignored.
- API pages are grouped by entry point (`API: root`, `API: scene`, `API: web`,
  `API: ssr`, `API: compiler`); the index stays in `API`.

## 2026-12-11 — state values in component props

A braced prop compiles to one getter. Components unwrap one level with `read`, so
`checked={on}` passes a getter that returns the state function, and a function is
always truthy. Pass the result instead: `checked={on()}`. Verified against the
compiler output and a native scene dump; the review claim that both forms work was
wrong. The docs and examples now call state values in props.

`check-snippets.mjs` builds every complete snippet for web and native. It skips
compiler-only snippets (they import Node built-ins) and host or DOM snippets
(custom hosts, hydration) where a native run is not meaningful. Those are still
typechecked by `extract-snippets.ts`.

## 2026-12-11 — API examples

Every component page has an example in its guide; the generated API page links to
it. Public functions and helpers have a runnable example and a behaviour section.
Low-level host and signal primitives that only a custom host or a test calls keep
their declarations as the contract and have no example. No placeholder examples
remain.
