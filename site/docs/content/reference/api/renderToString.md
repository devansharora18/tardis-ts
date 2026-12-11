---
title: renderToString
description: Render a scene to an HTML string without a DOM.
group: API: ssr
order: 10
---

# renderToString

Render a scene to an HTML string without a DOM.

## Signature

```ts
function renderToString(factory: Factory): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `factory` | `Factory` | — | — |

## Returns

`string`

## Example

```tsx
import { renderToString } from '@devansharora18/tardis-ts/ssr'

function App() {
  return <h1>Hello</h1>
}

const html = renderToString(App)
console.log(html)
```

## Behaviour

Installs a StringHost, renders the factory, and returns the serialized tree. It restores the previous host global.

## Mistakes

Wrong: call it in the browser when you need event handlers. Right: use `render` on the client.

## See also

- [SSR and hydration](../../guides/ssr-hydration.md)

Source: `src/ssr/render.ts`. Package: `@devansharora18/tardis-ts/ssr`.
