# Framework capability audit — after the text-engine miss

Date: 2026-12-09. Scope: the v2 TSX framework, native core, web/SSR hosts,
examples, CLI, tests, and docs.

## What was actually missed

The original miss was not "Word needs a rich editor". It was treating **text as
a paint primitive** instead of a text system. `Text` was a string + style;
`TextField` was an input-shaped widget; mixed inline text became a flex row;
the browser got `contenteditable` and native got a line editor. Five separate
text paths grew around that assumption:

| Path | Model | Editing | Selection | Wrapping |
|---|---|---|---|---|
| `text` node | one string, inherited style | none | none | one shaped block |
| mixed `<p>Hello <strong>world</strong></p>` | row of text nodes | none | none | per span, not per paragraph |
| `TextField` | one string | keyboard, IME, clipboard | caret + anchor | spans per logical line |
| web `RichEditor` | DOM HTML | browser `contenteditable` | DOM Range | browser |
| native `RichTextEditor` | `RichRun[]` | custom engine | UTF-16 offsets | one shaped buffer |

The new engine fixed the last row for Word, but it did not fix the framework's
text model. The other four paths still disagree about wrapping, caret placement,
selection, IME, undo, accessibility, and persistence.

## Reference model for a text engine

A complete editor owns these layers. The framework currently implements parts
of 2–5 and almost none of 6–10.

1. **Document model** — stable block/run identities, transactions, undo groups.
2. **Unicode** — grapheme clusters (UAX #29), word/line breaking (UAX #14),
   bidi (UAX #9), normalization.
3. **Shaping and measurement** — font fallback, ligatures, line height,
   ellipsis, line clamp, measurement feedback to layout.
4. **Geometry** — glyph hit-testing, caret boxes/affinity, selection rectangles,
   caret-into-view, scroll.
5. **Editing** — insert/delete, split/merge, drag selection, IME preedit/commit,
   rich clipboard, table cells, links.
6. **History** — transactions, coalescing, undo/redo, redo invalidation.
7. **Formatting** — inline marks, block styles, paragraph/character styles,
   tables, links, fields.
8. **Accessibility** — value, selection, caret, text changes, AT actions.
9. **Assistance** — spellcheck, find/replace, autocomplete, input validation.
10. **Verification** — emoji/combining/bidi/IME/clipboard/undo/visual/perf tests.

## Text engine: current state and gaps

### Covered by the native `RichText`/`RichTextEditor`

- Inline bold/italic/underline/family/size/color runs.
- One cosmic-text shaping pass per paragraph, wrapped visual lines.
- Pointer hit-test (`Buffer::hit`) and caret/selection painting from UTF-16
  offsets, including wrapped lines (`caret_point`).
- Keyboard editing, split/merge, Ctrl+A/Z/Y/C/X/V, double-click word selection,
  collapsed formatting applied to the word under the caret.
- Per-run color/underline paint, AccessKit value/actions, web/SSR run spans.

### Missing or partial

| Gap | Evidence | Effect |
|---|---|---|
| Grapheme clusters | `previousChar`/`nextChar` only join surrogate pairs (`src/scene/rich.ts`); no `Intl.Segmenter` | Backspace/arrows split combining marks and ZWJ emoji |
| Bidi editing | `caret_x` ignores `run.rtl`; `wordStart` is LTR-oriented; no bidi tests | Arabic/Hebrew caret and selection can be on the wrong side |
| IME preedit | `onText` ignores `composition: 'update'` (`src/scene/rich.ts`); TextField has a preedit overlay | Native rich editor shows nothing while composing |
| Cross-block selection | selection lives in one block; `onPointerMove` ignores other nodes | Can't select a sentence across paragraphs |
| Table cell editing | `PageTable` is read-only | Word tables remain view-only |
| Links | run model has no href; `parseInlineRuns` keeps only link styling | Links cannot be opened/edited |
| Caret scroll-into-view | `ScrollView` has no `scrollTo`/ensure-visible; Word page never follows the caret | Typing below the fold leaves the caret off-screen |
| Caret blink | caret is a static rectangle | Editors feel non-native |
| Rich clipboard | `writeClipboard`/`pasteClipboard` move plain text | Copy/paste loses formatting |
| Spellcheck / find / replace | no API or native path | Web gets browser spellcheck; native gets none |
| Text a11y selection | AccessKit sets value/actions, not selection/caret ranges | Screen readers cannot track selection |
| Custom fonts | `text.rs` maps to Liberation Sans/Serif and JetBrains Mono only | No app font assets; fallback depends on the host |
| Measurement API | JS cannot ask the scene for a node's measured size | Auto-height text, variable row heights, tooltips, and caret scroll need estimates |
| `TextField` pointer caret | `TextField` has no `onPointerDown`; only `caretOnFocus` | Clicking a text field still sends the caret to start/end |
| `TextField` visual-line arrows | `vertical` uses `\n` lines, not wrapped visual lines | Up/down jumps in wrapped text |
| `TextField` undo | Ctrl cases are A/C/X/V/Home/End only | No undo/redo in the basic input |
| Mixed text wrapping | `textHost` makes a flex row for mixed children | Inline runs wrap at span boundaries, not word boundaries |
| Word web/native parity | web uses `contenteditable`, native uses `RichRun` | Same TSX, different IME/table/link/find behavior |

## The deeper framework misses

### 1. Stable identity and keyed reconciliation (P0)

`reconcileDynamic` destroys every previous child and mounts the new list
(`src/scene/mount.ts`). `key` is ignored. Any dynamic array rebuilds its
subtrees; focus, caret, local component state, scroll, and IME composition are
lost.

This is not theoretical: `BlockEditor` reads `blockVersion()` inside an
expression child and `updateBlockRuns` increments `blockVersion` on every
keystroke. Every key rebuilds **all Word blocks**, not just the edited one. The
controlled caret/focus masks it, but it is the wrong model for a text engine.

Needed: keyed reconciliation, stable scene identities, and a bounded patch per
keystroke.

### 2. Layout measurement feedback (P0)

- `ScrollView` requires explicit `contentHeight` (`src/scene/scroll.ts`).
- `VirtualList` requires a fixed `rowHeight` (`src/scene/virtual.ts`).
- Word estimates the native page height (`lib/page.ts`); web measures DOM.
- Dialogs/popovers/tooltips cannot size to content.
- Caret-into-view and variable-row lists are blocked.

Needed: a host measurement query or layout observer that returns a node's
computed size, then variable-height virtualization and auto-sized overlays.

### 3. General text input primitives (P0)

`TextField` is the framework's only general input. It lacks pointer caret,
undo, visual-line navigation, grapheme/bidi handling, spellcheck, rich
clipboard, and a selection API. Every app (todo, chat, forms, spreadsheet cell,
code editor) inherits those limits.

Needed: one `EditableText` controller shared by `TextField` and `RichTextEditor`
with a selection model, transactions, Unicode segmentation, IME, and clipboard.

### 4. Layout and composition (P1)

- Flexbox only. No grid, aspect ratio, sticky, `order`, `alignContent`,
  `min-content`/`max-content`, or percentage units.
- No native z-index, stacking contexts, transforms, shadows, or portals.
  Dialogs are in-tree and can be clipped; the spreadsheet note clips natively.
- No transitions/animations; no animation scheduler.
- `overflow` is hidden/visible only; scrolling is a hand-rolled `ScrollView`.
- No horizontal scrolling; narrow spreadsheets/kanban/paint clip natively.

### 5. Interaction and platform input (P1)

- No hover (`onPointerEnter/Leave`), focus-visible, `:hover/:focus/:active`
  style states, or custom cursors beyond role-based native cursors.
- No pointer capture, context menu, drag/drop, gesture recognition, long press,
  pinch, momentum, touch drag-scroll, or PageUp/PageDown scrolling.
- Keyboard shortcuts are per-app; no shortcut registry or command system.
- No file dialogs, menus, notifications, tray, multi-window, deep links, or
  auto-update. One window per process.

### 6. Application framework (P1)

- Routing: file routes are separate documents; no nested layouts, soft
  transitions, prefetch, filesystem dynamic routes, 404, per-route metadata, or
  route-level error boundaries. `scrollRestoration` exists.
- SSR: hydration adopts markup, but there is no streaming, data prefetch,
  server-bundle/prerender CLI, or per-route metadata.
- Forms: flat fields only; no arrays/nested fields, schema adapters, file/date/
  password/autofill/masked inputs.
- State: no context, reducer, store, suspense, or async transition primitive.
- Undo/redo is reimplemented per example; no history/transaction primitive.

### 7. Accessibility and internationalization (P0/P1)

- AccessKit exports roles, names, values, bounds, focus, and actions; text
  selection/caret and live-region behavior are not exposed.
- No axe run, screen-reader pass, or browser matrix (Safari/Firefox).
- No locale/date/number/plural APIs, no RTL layout/editing, no custom font
  loading/fallback contract, no CJK/emoji font strategy.

### 8. Rendering and performance (P1)

- CPU raster with per-glyph swash blits; no glyph atlas or shaped-buffer cache.
- JSON patches; structural updates clone the scene.
- Paint walks the full tree; no z-order/occlusion culling.
- wgpu presents CPU frames, not GPU geometry/text.
- No text-heavy benchmark or editor typing-latency measurement.

### 9. Tooling, testing, packaging, security (P1/P2)

- Dev loop restarts native apps; web reloads the page. No HMR/state preservation
  or source maps.
- Devtools is DOM-only; no native inspector, time travel, owner view, or
  network/resource panel.
- No native text/IME/a11y E2E, no visual-regression suite for all examples, no
  patch-protocol fuzzing, no browser matrix in CI.
- macOS/Windows GUI smoke and signing are host checks; no Windows arm64, mobile,
  or auto-update.
- No CSP/security headers in generated web shells; QuickJS `fetch` is
  unrestricted; the native webview fallback serves localhost without auth.

## What is already tracked (not new findings)

These are in `docs/TODO.md` / `docs/TODO-framework.md` and should not be
presented as research discoveries:

- Keyed reconciliation, pointer caret placement, touch scrolling, animations,
  portals, z-index/transforms/shadows, multiple windows, panic boundary.
- GPU geometry/text, image formats, multiline ellipsis.
- Streaming SSR, nested forms, HMR, source maps, `inspect`, devtools panels.
- Native a11y pass, layout parity, browser matrix, macOS/Windows smoke.
- Word page breaks/comments/DOCX; spreadsheet horizontal scroll; editor
  find/replace/LSP; example polish.

## New/high-value findings

1. **Five text paths** with no shared model; the rich engine is Word-specific.
2. **Every Word keystroke rebuilds all blocks** through `blockVersion` +
   dynamic-list teardown.
3. **No measurement feedback**, so auto-height text, variable lists, caret
   scroll, and content-sized overlays are structurally blocked.
4. **No grapheme/bidi editing contract**; Unicode shaping is not enough.
5. **No IME preedit in the rich editor**; native composition is invisible.
6. **No text selection/caret in the accessibility tree**; only value/actions.
7. **No font-loading/fallback contract**; three bundled families only.
8. **Mixed inline text does not wrap as a paragraph**; it is a flex row.
9. **`TextField` has no pointer caret, undo, or visual-line navigation**, and
   every app uses it.
10. **Web and native Word still run different editors**, so parity claims need
    a shared behavior suite, not just the web E2E.
11. **Docs are materially stale** after recent work (see below).

## Stale docs that now mislead

- `docs/TSX.md` events: "Pointer moves, keyboard, focus, IME, and text input
  are not wired yet." False.
- `docs/TSX.md` keyboard: "Text input, IME, and clipboard are not implemented."
  False.
- `docs/TSX.md` known boundaries: "Text input is single-line and caret-only; no
  selection, multiline, or IME." False for `TextField`; rich editor adds more.
- `docs/TSX.md` known boundaries: "Native accessibility attributes are stored;
  accesskit is not wired." False.
- `docs/TSX.md` known boundaries: "Resources are not abortable yet." False.
- `docs/TSX.md` known boundaries: "Web has no SSR/hydration." False.
- `docs/TSX.md` style list omits `fontFamily`, `fontStyle`, `textOverflow`,
  `whiteSpace`, `pointerEvents`, and web-only `zIndex`.
- `docs/TODO-framework.md` native-only limits says the native cursor is still
  the OS arrow; role-based cursors now exist.
- `docs/TODO-framework.md` Word app row still implies rich text is not done;
  native rich text is partial.
- `docs/API.md` limits still says pointer caret placement is not implemented;
  it is implemented for `RichText`, not `TextField`.

## Priority roadmap

### P0 — make text and identity foundational

1. Keyed reconciliation + stable scene IDs; no dynamic-list teardown for a
   single edit.
2. Unified text model/controller: `TextRun`, selection, transactions, IME,
   grapheme/word/bidi segmentation; `TextField` and `RichTextEditor` on it.
3. Measurement/layout feedback API; caret-into-view; auto-height/variable lists.
4. Native rich editor: IME preedit, cross-block selection, editable tables,
   links, rich clipboard, spellcheck/find.
5. Unicode/IME/selection/accessibility test suite; web/native behavior parity
   harness for Word.

### P1 — interaction and composition

- Hover/focus-visible states, pointer capture, context menu, drag/drop, gestures,
  touch drag-scroll, horizontal scroll.
- Grid, z-index/stacking, transforms, shadows, sticky, aspect ratio, portals,
  animations.
- Form input types, nested fields, autofill/password/date/file.
- Route layouts/404/soft transitions; streaming SSR/data prefetch.
- a11y live regions/selection, browser matrix, native E2E.

### P2 — platform and product hardening

- File dialogs, menus, notifications, tray, multi-window, deep links, auto-update.
- GPU text/geometry, glyph atlas, patch encoding, typing-latency benchmarks.
- Devtools native/time travel/network; source maps; HMR.
- Windows arm64, mobile, signing, security headers/CSP.

## Recommendation

Do not add another text-heavy example until P0.1–P0.3 are fixed. The current
Word engine proves the rendering and editing model, but the framework primitives
under it (identity, measurement, text controller) are still the bottleneck. The
smallest next step is keyed reconciliation plus a measurement query; both unblock
the editor and variable-height lists without a rewrite.
