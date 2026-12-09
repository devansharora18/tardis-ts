# Word

```
app.tsx                       root entry for `/`
tardis.json                   desktop host config: webview at 1440x900
pages/word/main.tsx           office shell, ruler, page scroll, ribbon routing
components/RichEditor.tsx     contenteditable page editor (web and desktop)
components/BlockEditor.tsx    block editor fallback for `--native`
components/PageTable.tsx      native tables
components/Ruler.tsx          page ruler
components/NavigationPane.tsx document search, selection, and deletion
components/ColorSwatches.tsx  text colors
components/ribbons/           one file per File/Home/Insert/Layout/Review/View
lib/model.ts                  document type, seed, limits, persistence loader
lib/blocks.ts                 native block defaults and style resolution
lib/state.ts                  signals, viewport layout, rich format state
lib/actions.ts                document edits, save/export/print
lib/rich.ts                   selection-safe formatting commands and insertion
lib/html.ts                   markdown <-> editor HTML and Word export
lib/page.ts                   native page height estimate and measurement
lib/markdown.ts               block parser, word count, reading time
lib/store.ts                  barrel over state/actions
```

`app.tsx` is the `/` entry and mounts `pages/word/main.tsx`. On web, the page
is a real `contenteditable` editor mounted inside the scene page host, so text,
fonts, sizes, colors, tables, lists, and links are edited directly.

On desktop, `tardis.json` selects the webview host. `tardis-ts run` builds the
web bundle, serves it on `127.0.0.1`, and opens it in a system WebView, so the
desktop editor is the same DOM and the same `RichEditor` as the browser.
`--native` selects the `BlockEditor` fallback: every paragraph, heading, list
item, quote, and code block is a live `TextField`, and the ribbon applies
block-level font, size, color, marks, alignment, and style changes.

Build the WebView host once:

```
npm run build:native:webview
node dist/bin/tardis-ts.js run examples/word/app.tsx
```

The markdown/HTML projections are kept for counts, export, and persistence.
