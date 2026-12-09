# Word

```
app.tsx                       root entry for `/`
pages/word/main.tsx           office shell, ruler, page scroll, ribbon routing
components/RichEditor.tsx     contenteditable page editor mounted on web
components/PageContent.tsx    native markdown fallback renderer
components/PageTable.tsx      native tables
components/Ruler.tsx          page ruler
components/NavigationPane.tsx document search, selection, and deletion
components/ColorSwatches.tsx  text colors
components/ribbons/           one file per File/Home/Insert/Layout/Review/View
lib/model.ts                  document type, seed, limits, persistence loader
lib/state.ts                  signals, viewport layout, rich format state
lib/actions.ts                document edits, save/export/print
lib/rich.ts                   selection-safe formatting commands and insertion
lib/html.ts                   markdown <-> editor HTML and Word export
lib/inline.ts                 native inline markdown runs
lib/page.ts                   native page height estimate and measurement
lib/markdown.ts               block parser, word count, reading time
lib/store.ts                  barrel over state/actions
```

`app.tsx` is the `/` entry and mounts `pages/word/main.tsx`. On web, the page
is a real `contenteditable` editor mounted inside the scene page host, so text,
fonts, sizes, colors, tables, lists, and links are edited directly. The
markdown projection is kept for word counts and the native renderer. On native,
`PageContent` renders that markdown read-only until a native rich editor lands.
