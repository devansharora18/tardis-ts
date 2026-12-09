# Examples

Four apps live in `examples/<name>/app.tsx` and run on native and web. They
share `examples/shared/office.tsx`: an original light Fluent-class shell with
title bar, ribbon or toolbar, status bar, drawn icons, and a per-app accent. No
vendor icons or artwork are copied.

| Example | What it demonstrates |
|---|---|
| `word` | page canvas, native rich text, ruler, tables, markdown source |
| `spreadsheet` | ribbon, 100k × 10, formats, ranges, sort, sheets, CSV |
| `paint` | brush/eraser, undo/redo, PNG export, responsive canvas |
| `react-todo` | `useState` array, `useMemo` filter, controlled field |

The inactive apps (Slides, old editor, PDF, Calendar, Contacts, Board, Chat,
Calculator, Weather, Photos, Forms, Directory, Counter, Starter) and both React
references live in `examples-extra/`. They are not part of the site build.

Build either target:

```sh
node dist/bin/tardis-ts.js build examples/<name>/app.tsx --out /tmp/app.js
node dist/bin/tardis-ts.js build examples/<name>/app.tsx --target web --out /tmp/web/app.js
node dist/bin/tardis-ts.js screenshot examples/<name>/app.tsx -o shot.png
```

`test/examples/build.test.ts` builds all four active examples for web;
`test/examples/apps-web.test.ts` mounts the shells and checks key interactions.
