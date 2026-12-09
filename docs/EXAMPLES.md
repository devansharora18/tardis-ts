# Examples catalog

Four Tardis apps live in `examples/`, and all four run on native and web. They
share `examples/shared/office.tsx`, an original light Fluent-class shell with
title bar, ribbon or toolbar, status bar, drawn icons, and a per-app accent. No
vendor icons or artwork are copied.

| App | Path | Highlights |
|---|---|---|
| Tardis Word | `examples/word` | rich page editing, fonts/sizes/colors, tables, ruler |
| Tardis Sheet | `examples/spreadsheet` | ribbon, 100k × 10, formats, sort, sheets, CSV |
| Tardis Paint | `examples/paint` | responsive 1920×1080 canvas, brush/eraser, undo/redo, PNG export |
| Tardis Todo | `examples/react-todo` | `useState` array, `useMemo` filter, controlled field |

Word, Sheet, and Paint use the larger-app layout: `app.tsx` for `/`,
`pages/<name>/main.tsx` for the page, `components/` with one component per file,
and `lib/` for pure logic. Sheet and Word follow Paint:
`pages/{sheet,word}/main.tsx`, `components/ribbons/` per tab, and small `lib/`
modules with a `store.ts` barrel. Word adds `rich.ts`, `html.ts`, `blocks.ts`,
`page.ts`, and `markdown.ts`. Todo is the small hooks example.

Build any example:

```sh
node dist/bin/tardis-ts.js build examples/word/app.tsx --out /tmp/word.js
node dist/bin/tardis-ts.js build examples/spreadsheet/app.tsx --target web --out /tmp/sheet-web/app.js
node dist/bin/tardis-ts.js screenshot examples/paint/app.tsx -o paint.png
```

The todo is checked against the React reference on every change:

```sh
npm run parity:todo
```

It builds both apps, drives the same scenario in Chromium, compares geometry,
state vectors and screenshots, then runs the native bundle through the same
layout check. The report is [parity/todo.md](parity/todo.md). Paint has the same
harness in `npm run parity:paint`.

`test/examples/build.test.ts` builds every active example for web; formula,
paint PNG, spreadsheet edit/sort, Word formatting, markdown, and app-mount tests
live in `test/examples/`. `test/web/dom.test.ts` guards the base border and
text-field behavior.

Native file dialogs are not implemented, so file import/export in Word and Paint
is web-oriented; native persistence uses `localStorage`.

## Interactions worth trying

The examples are interaction demos, not screenshots; each one holds state and
answers the keyboard.

- **Sheet** — click a cell and type, press F2, or double-click to edit in place;
  Enter, Tab, and Shift+Tab commit, Escape cancels. Drag across cells or
  Shift-click a range (cell text is not selectable while dragging), then sort,
  format, fill, aggregate, or copy it. Ctrl/Cmd shortcuts keep working after
  ribbon commands, and the ribbon wraps below 1180 px. Long notes run over empty
  cells. Run `npm run e2e:sheet` for the full browser pass.
- **Word** — click anywhere on the page and type. Select text, then use the
  ribbon for font family, size, color, bold/italic/underline, alignment, lists,
  or built-in styles. Insert tables, links, code, and dividers. Search and the
  document list are live; below 1000 px navigation becomes a full-width panel.
- **Paint** — the canvas scales with the window and the pointer still lands on
  the right pixel; the undo counter tracks the stack.
- **Todo** — type a task, press Enter, and filter with the status buttons; the
  controlled field keeps focus and the counts follow the list.

Every active example is checked by `scripts/e2e/audit.mjs` at 1280×800 and
800×600 for console errors, horizontal overflow, clipped text and hit targets
under 22 px.

## Extra examples

The other apps and both React references live in `examples-extra/` and are not
part of the site build. See [examples-extra/README.md](../examples-extra/README.md).
They still build from that location:

```sh
node dist/bin/tardis-ts.js build examples-extra/slides/app.tsx --target web
```

Tardis Code, a VS Code-class app built in Tardis TS, is the planned fifth
active example.
