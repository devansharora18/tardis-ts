---
title: Routing
description: Add routes, params, guards, and browser history with createRouter.
group: Guides
order: 3
---

# Routing

This page adds routes, params, guards, and browser history to an app.

## Goal

Show a list page and a detail page. Guard the detail page. Use browser history on web.

## Final code

```tsx
import '@devansharora18/tardis-ts/web'
import {
  createRouter,
  Link,
  render,
  Router,
} from '@devansharora18/tardis-ts/scene'

const router = createRouter({ history: true })

function ListPage() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>People</h1>
      <Link router={router} to="/people/1">Ada Lovelace</Link>
      <Link router={router} to="/people/2">Alan Turing</Link>
    </main>
  )
}

function DetailPage(params: { id: string }) {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <Link router={router} to="/">Back</Link>
      <h1>Person {params.id}</h1>
    </main>
  )
}

render(
  <Router
    router={router}
    routes={{
      "/": ListPage,
      "/people/:id": (params) => <DetailPage id={params.id!} />,
    }}
    fallback={() => <p style={{ padding: 32 }}>Not found</p>}
  />,
)
```

## Walkthrough

`createRouter({ history: true })` uses `window.history` and `popstate` on web.
Without `history`, it uses an in-memory stack. Native apps use the memory router.

`matchPath("/people/:id", "/people/1")` returns `{ id: "1" }`.
The `Router` component matches the first route pattern and calls its renderer.

`Link` calls `router.navigate(to)` on click.

## Guards

A guard receives `{ to, from, params }`. Return `false` to block, or a path string to redirect.

```tsx
// fragment
const guards = {
  "/admin": () => (signedIn() ? true : "/login"),
}

<Router router={router} routes={routes} guards={guards} />
```

## Lazy routes

`lazy` maps a pattern to a loader. The result is cached.

```tsx
// fragment
const lazy = {
  "/settings": () => import("./settings"),
}
```

## Limits

- Routes are matched in object insertion order.
- `*` matches the rest of a path. There is no separate 404 route type.
- Nested layouts and route-level error boundaries are not implemented.
- Filesystem route files are separate documents in this repository. The in-app router is separate.

## See also

- [Router](../reference/components/Router.md)
- [Link](../reference/components/Link.md)
- [Async data](async-data.md)
