Purpose: Wrap rendered body HTML in a document shell.
## Example
```ts
import { renderDocument } from '@devansharora18/tardis-ts/ssr'

const html = renderDocument("<main>Hello</main>", {
  title: "Demo",
  script: "/app.js",
})
console.log(html)
```
## Behaviour
Writes `<!doctype html>`, a `<title>`, optional head markup, and an optional script tag. The body is inserted unchanged.
## See also
- [SSR and hydration](../../guides/ssr-hydration.md)
