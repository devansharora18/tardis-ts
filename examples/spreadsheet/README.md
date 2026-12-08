# Sheet

```
app.tsx                       root entry for `/`
pages/sheet/main.tsx          office shell composition and ribbon routing
components/Cell.tsx           one grid cell, editor, and drag input
components/Grid.tsx           virtualized body, row headers, selection
components/GridHeader.tsx     column headers and used-range corner
components/SelectionBars.tsx  range outline and fill handle
components/FormulaBar.tsx     name box and formula field
components/SheetTabs.tsx      sheet add/switch/delete tab strip
components/FillSwatches.tsx   fill palette
components/ribbons/           one file per File/Home/Insert/Formulas/Data/View
lib/model.ts                  sizes, types, seed workbook, persistence loader
lib/state.ts                  signals, selectors, viewport layout, grid focus
lib/actions.ts                editing, formats, sort, sheets, save/open, CSV
lib/keyboard.ts               grid and app shortcut routing
lib/store.ts                  barrel over state/actions/keyboard
lib/format.ts                 number/currency/percent formatting
lib/formula.ts                formula parser, ranges, shiftFormula
lib/bench.ts                  optional 100k-row scroll benchmark
```

`app.tsx` is the `/` entry and mounts `pages/sheet/main.tsx`. The page owns the
shared office shell and picks a ribbon; components own layout and input;
`lib/` holds pure helpers plus the signal store. `store.ts` only re-exports
`state`, `actions`, and `keyboard`, so components import one path.
