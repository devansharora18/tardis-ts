# Extra examples

Inactive reference apps, kept for history and for the still-runnable tests in
`test/examples/`. They are not part of the site build and are not typechecked by
`npm run typecheck:apps`.

The four active apps live in `../examples/`: Word, Sheet, Paint, Todo, plus
`shared/` which all four use.

These moved here when the project narrowed to four flagship apps:

| App | Path |
|---|---|
| Tardis Slides | `slides/` |
| Tardis Code (old editor) | `editor/` |
| Tardis PDF | `pdf-editor/` |
| Tardis Calendar | `calendar/` |
| Tardis Contacts | `contacts/` |
| Tardis Board | `kanban/` |
| Tardis Chat | `chat/` |
| Tardis Calculator | `calculator/` |
| Tardis Weather | `weather/` |
| Tardis Photos | `image-viewer/` |
| Tardis Forms | `forms/` |
| Tardis Directory | `virtual-10k/` |
| Tardis Counter | `native-counter/` |
| Tardis Starter | `starter/` |
| React Todo reference | `react-todo-reference/` |
| React Paint reference | `react-paint-reference/` |

They import the active tree with relative paths such as
`../../examples/shared/office`, so they still build from this location:

```sh
node dist/bin/tardis-ts.js build examples-extra/slides/app.tsx --target web
```

The old editor will be replaced by Tardis Code, a VS Code-class app built in
Tardis TS.
