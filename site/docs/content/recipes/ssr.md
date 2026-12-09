---
title: SSR page with hydrate
description: Render HTML on the server and remount on the client.
group: Recipes
order: 14
---

# SSR page with hydrate

Render HTML on the server and remount on the client.

## Goal

Render HTML on the server and remount on the client.

## Final code

Complete files from `examples/docs/recipes/ssr/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'
import { Screen } from './screen'

render(<Screen />)
```

`client.ts`:

```ts
import { hydrate } from '@devansharora18/tardis-ts/ssr'
import { Screen } from './screen'

hydrate(Screen, document.getElementById('app')!)
```

`screen.tsx`:

```tsx
import { useState } from '@devansharora18/tardis-ts/scene'

export function Screen() {
  const [name] = useState('Ada')
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Server-rendered</h1>
      <p>Hello {name}</p>
    </main>
  )
}
```

`server.ts`:

```ts
import { renderDocument, renderToString } from '@devansharora18/tardis-ts/ssr'
import { Screen } from './screen'

const body = renderToString(Screen)
const html = renderDocument(body, { title: 'SSR', script: '/app.js' })
console.log(html)
```

[Native screenshot](./ssr.png)

## Walkthrough

`renderToString` serializes the scene. `hydrate` compares text and remounts the live tree.

## Variations

Add a small server with Node and serve `/app.js`.

## Limits

Hydration is a verified remount, not node adoption.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
