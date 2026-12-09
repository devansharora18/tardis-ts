---
title: SSR and hydration
description: Render a scene to HTML on the server and remount it on the client.
group: Guides
order: 7
---

# SSR and hydration

This page renders a scene to HTML on the server and remounts it on the client.

## Goal

Export the app component. Render it with `renderToString` on the server. Call `hydrate` on the client.

## Final code

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

export function App() {
  const [name] = useState("Ada")
  return <h1>Hello {name}</h1>
}

if (typeof document !== "undefined") render(<App />)
```

`server.ts`:

```ts
// fragment
import { renderDocument, renderToString } from '@devansharora18/tardis-ts/ssr'
import { App } from './app'

const body = renderToString(App)
const html = renderDocument(body, { title: 'Hello', script: '/app.js' })
console.log(html)
```

`client.ts`:

```ts
// fragment
import { hydrate } from '@devansharora18/tardis-ts/ssr'
import { App } from './app'

hydrate(App, document.getElementById("app")!)
```

## Walkthrough

`renderToString` installs a `StringHost` and captures the same patch stream used by native and web.
It returns a fragment of semantic HTML with inline styles and ARIA.

`renderDocument` wraps the fragment in a document shell. Pass `title`, `head`, and `script`.

`hydrate` renders into a staging web host, compares text, warns on mismatch, then moves the live tree into the container.
It does not adopt server nodes in place.

## Variations

- Use `onMismatch(server, client)` to log differences.
- Split the app into a server entry and a client entry so the client bundle stays small.
- Keep `render(<App />)` behind a `typeof document` guard.

## Limits

- No streaming SSR.
- No data prefetch or server bundle CLI.
- Hydration is a verified remount, not node adoption.
- Server output uses inline styles; there is no CSS extraction.

## See also

- [Hosts](../concepts/hosts.md)
- [renderToString](../reference/api/renderToString.md)
- [hydrate](../reference/api/hydrate.md)
