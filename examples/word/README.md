# Word

```
app.tsx                       root entry for `/`
tardis.json                   desktop host config: native at 1440x900
pages/word/main.tsx           office shell, ruler, page scroll, ribbon routing
components/RichEditor.tsx     contenteditable page editor for web
components/BlockEditor.tsx    native page built from RichTextEditor blocks
components/PageTable.tsx      table rendering (native cells are read-only)
components/Ruler.tsx          page ruler
components/NavigationPane.tsx document search, selection, and deletion
components/ColorSwatches.tsx  text colors
components/ribbons/           one file per File/Home/Insert/Layout/Review/View
lib/model.ts                  document type, seed, persistence, inline runs
lib/blocks.ts                 native block defaults and style resolution
lib/state.ts                  signals, viewport layout, native cursor
lib/actions.ts                block/run edits, split/merge, formatting, undo
lib/rich.ts                   web selection commands and native formatting
lib/html.ts                   markdown <-> editor HTML and Word export
lib/page.ts                   native page height estimate and measurement
lib/markdown.ts               block parser, word count, reading time
lib/store.ts                  barrel over state/actions
```

`app.tsx` is the `/` entry and mounts `pages/word/main.tsx`. On web, the page
is a real `contenteditable` editor mounted inside the scene page host.

On desktop, `tardis.json` selects the native host. Each block is a
`RichTextEditor` from the scene package: click placement comes from the shaped
buffer, selection and caret are painted by the Rust core, and typing, arrows,
Home/End, Backspace/Delete, Enter split, Backspace-at-start merge, Ctrl+A/Z/Y,
and Ctrl+C/X/V operate on inline runs. The ribbon applies bold/italic/underline,
font family/size/color, alignment, styles, and lists to the selection or the
next typed text.

Build and run the native app:

```
npm run build:native
node dist/bin/tardis-ts.js run examples/word/app.tsx
```

The same web bundle can still run in a desktop WebView for comparison or as a
fallback:

```
npm run build:native:webview
node dist/bin/tardis-ts.js run examples/word/app.tsx --webview
```

Native limits: table cells are read-only, selection is per block, the clipboard
is plain text, and IME composition is committed on completion without a
native preedit overlay. The web editor remains the reference for those flows.

The markdown/HTML projections are kept for counts, export, and persistence.
