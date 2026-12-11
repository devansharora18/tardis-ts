---
title: renderDocument
description: Wrap rendered body HTML in a document shell.
group: API: ssr
order: 10
---

# renderDocument

Wrap rendered body HTML in a document shell.

## Signature

```ts
function renderDocument(bodyHtml: string, options?: DocumentOptions): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `bodyHtml` | `string` | — | — |
| `options`? | `DocumentOptions` | `{}` | — |

## Returns

`string`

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

Source: `src/ssr/render.ts`. Package: `@devansharora18/tardis-ts/ssr`.
