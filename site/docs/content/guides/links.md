---
title: Links and anchors
description: Use anchors for external URLs and Link for in-app routes.
group: Guides
order: 13
---

# Links and anchors

An `<a href>` is a text node. The web host renders a real anchor and sets `href`,
`target`, and `rel`. The native host exports the link role but does not open a
browser. Use the router for in-app navigation on both targets.

## External links

```tsx
import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'

function App() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <a href="https://example.com" target="_blank" rel="noreferrer">
        Open example.com
      </a>
    </main>
  )
}

render(<App />)
```

## In-app routes

`Link` calls `router.navigate` and keeps a stable element. It works on native,
where there is no address bar.

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const router = createRouter({ initial: "/" })

function App() {
  return (
    <Router
      router={router}
      routes={{
        "/": () => (
          <main style={{ padding: 32 }}>
            <Link router={router} to="/about">About</Link>
          </main>
        ),
        "/about": () => (
          <main style={{ padding: 32 }}>
            <Link router={router} to="/">Home</Link>
          </main>
        ),
      }}
    />
  )
}

render(<App />)
```

## Keyboard and semantics

- The web host gives `a` and `button` a default `tabIndex` when none is set.
- Both hosts forward `role`, `aria-*`, and `tabIndex`.
- `className` applies on web only.

## Limits

- Native anchors do not hand a URL to the system browser. Pair an anchor with a
  host command when you need that.
- There is no `download` attribute handling on either host.

## See also

- [Routing](routing.md)
- [Router](../reference/components/Router.md)
