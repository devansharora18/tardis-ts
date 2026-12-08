# Examples catalog

Seventeen Tardis apps live in `examples/`. Sixteen run on native and web; the
PDF editor is web-only because it depends on PDF.js canvas rendering and Blob
downloads. A real React 18 reference for the todo lives in
`examples/react-todo-reference`; it runs in the browser and is the oracle for
the parity harness.

| App | Path | Highlights |
|---|---|---|
| Tardis Counter | `examples/native-counter` | `useState`, terminal shell, starter |
| Tardis Todo | `examples/react-todo` | `useState` array, `useMemo` filter, controlled field |
| React Todo reference | `examples/react-todo-reference` | React 18 + ReactDOM oracle, same 800×600 layout |
| React Paint reference | `examples/react-paint-reference` | React 18 + ReactDOM oracle, shared CPU paint engine |
| Tardis Forms | `examples/forms` | createForm, validation, plans, async submit |
| Tardis Directory | `examples/virtual-10k` | 10k-row virtual table, search, inspector |
| Tardis Code | `examples/editor` | VS Code-like tabs, palette, minimap, syntax colors |
| Tardis Sheet | `examples/spreadsheet` | ribbon, 100k × 10, formats, sort, sheets, CSV |
| Tardis Word | `examples/word` | full-window page, ruler, tables, source pane, margins |
| Tardis Slides | `examples/slides` | themes, thumbnails, speaker notes, presenter |
| Tardis Paint | `examples/paint` | responsive 1920×1080 canvas, brush/eraser, undo/redo, PNG export |
| Tardis PDF | `examples/pdf-editor` | page thumbnails, reorder, rotate, annotate, export |
| Tardis Calendar | `examples/calendar` | month/agenda, filters, events, persistence |
| Tardis Contacts | `examples/contacts` | People list, card, editor, CSV export |
| Tardis Board | `examples/kanban` | columns, priorities, inspector, persistence |
| Tardis Chat | `examples/chat` | sidebar, bubbles, suggestions, OpenAI-compatible endpoint |
| Tardis Calculator | `examples/calculator` | expression parser, memory, history, keyboard |
| Tardis Weather | `examples/weather` | live Open-Meteo, 7-day forecast, saved places |
| Tardis Photos | `examples/image-viewer` | filmstrip, zoom, fit/fill, metadata |

Paint and its React reference use the same larger-app layout: `app.tsx` for
`/`, `pages/paint/main.tsx` for the page, `components/` with one component per
file, and `lib/` for pure engine/spec code. Sheet follows the same tree:
`pages/sheet/main.tsx`, one component per file plus `components/ribbons/`, and
`lib/{model,state,actions,keyboard,format,formula,bench}.ts` with a small
`store.ts` barrel. Word uses the same layout with `pages/word/main.tsx` and
`lib/{model,state,actions,inline,page,markdown}.ts`. Apply that tree to the next
large examples instead of growing a single `app.tsx`.

Build any example:

```sh
node dist/bin/tardis-ts.js build examples/editor/app.tsx --out /tmp/editor.js
node dist/bin/tardis-ts.js build examples/editor/app.tsx --target web --out /tmp/editor-web/app.js
node dist/bin/tardis-ts.js screenshot examples/spreadsheet/app.tsx -o sheet.png
```

Most office-style apps share `examples/shared/office.tsx`, an original
Fluent-class shell with no vendor artwork. The counter and todo use
`examples/shared/terminal.tsx` instead: a black-and-white material with small
labels, rounded panels and one white accent. Screenshots:

![Tardis Todo](screenshots/react-todo.png)

![Tardis Counter](screenshots/native-counter.png)

The todo is checked against the React reference on every change:

```sh
npm run parity:todo
```

It builds both apps, drives the same scenario in Chromium, compares
geometry, state vectors and screenshots, then runs the native bundle through the
same layout check. The report is [parity/todo.md](parity/todo.md).
 `test/examples/build.test.ts` builds
every example for web; formula, paint PNG, calculator, weather, chat, markdown,
and app-mount tests live in `test/examples/`. `test/web/dom.test.ts` guards the
base border and text-field behavior.

Native file dialogs are not implemented, so file import/export in Word, Paint,
Images, and PDF is web-oriented; native persistence uses `localStorage`.

## Interactions worth trying

The examples are interaction demos, not screenshots; each one holds state and
answers the keyboard.

- **Sheet** — click a cell and type, press F2, or double-click to edit in place;
  Enter, Tab, and Shift+Tab commit, Escape cancels. Drag across cells or
  Shift-click a range (cell text is not selectable while dragging),
  then sort, format, fill, aggregate, or copy it. Ctrl/Cmd shortcuts keep
  working after ribbon commands, and the ribbon wraps below 1180 px. Long notes
  run over empty cells. Run `npm run e2e:sheet` for the full browser pass.
- **Word** — the page scrolls with a visible scrollbar; B/I/U open the markdown
  source, focus it and insert in one click. Below 1200 px the source takes the
  full reading area; below 1000 px navigation does the same. Search and the
  document list are live, and the source editor scrolls without overlapping
  wrapped lines.
- **Slides** — Present takes the keyboard immediately (arrows, Space, Escape).
- **Board** — “My cards” filters to the current owner and the header counts
  update; the columns scroll below 1100 px.
- **Calendar** — times are validated (`9:30` is accepted, `25:00` is not) and
  an empty time creates an all-day event.
- **Paint** — the canvas scales with the window and the pointer still lands on
  the right pixel; the undo counter tracks the stack.
- **Chat** — the composer keeps focus across sends; the transcript is measured,
  not estimated.
- **Forms** — a failed submit puts the caret on the first invalid field.
- **Weather** — a failed request shows a retry banner and keeps the last
  forecast on screen.

Every example is checked by `scripts/e2e/audit.mjs` at 1280×800 and 800×600 for
console errors, horizontal overflow, clipped text and hit targets under 22 px.
