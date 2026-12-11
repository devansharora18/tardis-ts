---
title: Router
description: Match paths to components with params, guards, and history.
group: API: scene
order: 10
---

# Router

Match paths to components with params, guards, and history.

## Signature

```ts
function Router(props: RouterProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `props` | `RouterProps` | — | — |

## Returns

`SceneNode`

## Example

```tsx
import { createRouter, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const router = createRouter({ initial: '/', history: true })

function App() {
  return (
    <Router
      router={router}
      routes={{
        '/': () => <Link router={router} to="/about">About</Link>,
        '/about': () => <Link router={router} to="/">Home</Link>,
      }}
    />
  )
}

render(<App />)
```

## Behaviour

Routes match in insertion order. `:param` captures one segment; `*` matches the rest. A guard returns `true`, `false`, or a redirect path. A false guard renders `fallback`. Lazy loaders resolve once per route and are cached.

## Native vs web

`history: true` uses `window.history` and `popstate` on web. Native uses memory history. Scroll restoration is browser-only.

## Mistakes

Wrong: expect nested layouts. Right: compose the layout into each page.

## See also

- [Routing](../../guides/routing.md)
- [createRouter](createRouter.md)

Source: `src/scene/router.ts`. Package: `@devansharora18/tardis-ts/scene`.
