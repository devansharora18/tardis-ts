# Word

```
app.tsx                       root entry for `/`
pages/word/main.tsx           office shell composition and ribbon routing
components/PageContent.tsx    markdown blocks and inline runs
components/PageTable.tsx      document tables
components/Ruler.tsx          page ruler
components/PageToolbar.tsx    reading/source view switch and word stats
components/NavigationPane.tsx document search, selection, and deletion
components/SourcePane.tsx     scrolling markdown editor and caret status
components/ribbons/           one file per File/Home/Insert/Layout/Review/View
lib/model.ts                  document type, seed, limits, persistence loader
lib/state.ts                  signals, viewport layout, pane sizing
lib/actions.ts                document edits, styles, save/export/print
lib/inline.ts                 bold/italic/code/underline/link runs
lib/page.ts                   page height estimate and DOM measurement
lib/markdown.ts               block parser, word count, reading time
lib/store.ts                  barrel over state/actions
```

`app.tsx` is the `/` entry and mounts `pages/word/main.tsx`. The page owns the
shared office shell and picks a ribbon; components own layout and input;
`lib/` holds pure markdown helpers plus the signal state and actions.
