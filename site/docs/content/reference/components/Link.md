---
title: Link
description: Navigate a router with a clickable text link.
group: Components
order: 31
---

# Link

This page navigates a router with a clickable text link.

## Signature

```ts
Link(props: LinkProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `router` | `MaybeGetter<Router>` | — | Router that receives the navigation. |
| `to` | `MaybeGetter<string>` | `'/'` | Destination path. |
| `children`? | `unknown` | — | Link text. |
| `style`? | `unknown` | — | Text style. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render } from '@devansharora18/tardis-ts/scene'

const router = createRouter()

function App() {
  return (
    <main style={{ padding: 32 }}>
      <Link router={router} to="/settings">Settings</Link>
    </main>
  )
}

render(<App />)
```

## Behaviour

The link is a focusable span with `role="link"`. Click calls `router.navigate(to)`.
It does not render an `<a>` and does not perform a browser navigation.

## Native vs web

Both hosts use the same link. Web does not push a URL directly; the router does.

## Mistakes

Wrong: use `href`. Right: use `to` and a router.

Wrong: expect the browser back button on native. Right: use `router.back()` or in-app controls.

## See also

- [Routing](../../guides/routing.md)
