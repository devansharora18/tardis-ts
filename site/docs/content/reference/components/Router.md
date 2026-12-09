---
title: Router
description: Render the route that matches the current router path.
group: Components
order: 30
---

# Router

This page renders the route that matches the current router path.

## Signature

```ts
Router(props: RouterProps): DynamicValue
```

## Parameters

| Name | Type | Meaning |
|---|---|---|
| `router` | `MaybeGetter<Router>` | Router from `createRouter`. |
| `routes` | `MaybeGetter<RouteTable>` | Pattern to renderer map. |
| `fallback` | `() => SceneNode \| null` | No match. |
| `guards` | `MaybeGetter<Record<string, RouteGuard>>` | Per-pattern guard. |
| `lazy` | `MaybeGetter<Record<string, () => Promise<...>>>` | Per-pattern loader. |
| `loading` | `() => SceneNode \| null` | Lazy loading state. |
| `error` | `(error: Error) => SceneNode \| null` | Lazy failure. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const router = createRouter()

function Home() {
  return <Link router={router} to="/about">About</Link>
}

function About() {
  return <Link router={router} to="/">Home</Link>
}

function App() {
  return (
    <main style={{ padding: 32 }}>
      <Router router={router} routes={{ "/": Home, "/about": About }} />
    </main>
  )
}

render(<App />)
```

## Behaviour

The component matches routes in object insertion order. `:param` captures a segment. `*` matches the rest.
A guard returns `true`, `false`, or a redirect path. A false guard renders `fallback` or `null`.

Lazy loaders resolve once and are cached.

## Native vs web

With `createRouter({ history: true })`, web uses `window.history` and `popstate`. Native uses memory history.
Scroll restoration applies to browser history only.

## Mistakes

Wrong: pass a state getter without calling it. Right: pass a stable router object.

Wrong: expect nested layouts. Right: compose the layout in each page.

## See also

- [Routing](../../guides/routing.md)
- [createRouter](../api/createRouter.md)
