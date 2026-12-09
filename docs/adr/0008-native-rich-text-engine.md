# 0008 — Native rich-text engine for Word

Status: accepted, implemented for paragraph editing, 2026-12-09.

## Context

Desktop Word currently hosts the web bundle in a system WebView because the
native scene renderer cannot match `contenteditable`. The existing
`BlockEditor` puts one `TextField` on each paragraph, and `TextField` edits a
single string with block-level styles. It cannot place a caret inside wrapped
proportional text, keep inline runs, select across runs, or edit table cells.
Those are engine gaps, not bugs in the block editor.

The alternative to the WebView is to build the missing engine in the native
renderer: one shaped paragraph with inline runs, a caret and selection over the
shaped result, and host hit-testing so a click maps to a text offset.

## Decision

Build a native rich-text scene primitive, `RichText`:

- The document model is an ordered list of runs. A run carries `text`, `bold`,
  `italic`, `underline`, `family`, `size`, and `color`. Byte ranges are implicit
  in the concatenation order.
- The JS scene sends runs through a new `runs` patch op. `NodeKind::RichText`
  stores them.
- Layout shapes all runs in one `cosmic-text` buffer with per-run `Attrs`, so
  wrapping is continuous across style changes.
- Paint maps each glyph's byte offset back to its run for color and underline.
- Selection offsets are UTF-16 code units at the protocol boundary. Rust maps
  them to byte offsets when shaping.
- A later host query maps a pointer position to a text offset (`Buffer::hit`),
  and the caret/selection are painted by the Rust core from offsets.
- The editable controller, formatting commands, undo/redo, tables, clipboard,
  and IME are layered on this primitive. Word switches to it only after the
  desktop flow passes the same scenarios as web.

The system WebView remains the interim desktop default until the native engine
reaches parity. Other examples keep the native renderer unchanged.

## Alternatives

1. **Keep the WebView.** Exact parity now, but Word stops demonstrating the
   native renderer and the framework's native-first claim weakens.
2. **One scene node per character.** Gives hit-testing for free, but creates
   thousands of nodes and patches per document. Rejected for memory and frame
   cost.
3. **One scene node per word or run.** Wrapping breaks at run boundaries and
   still cannot place a caret inside a word. Rejected.
4. **Clone `contenteditable` semantics in JS.** Reimplements selection, IME,
   clipboard, undo, and DOM ranges in the scene layer. Rejected as a larger and
   less reliable version of this engine.

## Milestones

1. **Done.** RichText node, runs protocol, shaping, paint, web/SSR adapters,
   tests.
2. **Done.** Caret and selection state, click and drag offsets, selection/caret
   painting, arrows/Home/End, editing, IME commits.
3. **Done.** Word block integration with inline runs, split/merge, and the
   ribbon routed to selection or typing style.
4. **Partial.** Undo/redo and plain-text clipboard are in. Editable tables,
   cross-block selection, rich clipboard, and link editing remain.
5. **Done.** Native is the desktop default; `--webview` keeps the browser host
   as a fallback.

## Consequences

- The scene protocol gains a text-content op and the core gains a node kind.
  Older cores reject `runs` frames rather than silently dropping content.
- The web and SSR hosts must render runs, but they keep DOM text for web.
- The native renderer becomes the Word proof, not a block-level approximation.
- The native editor is the desktop default. Known limits live in `docs/TODO.md`.
