---
title: Login flow with router guard
description: Protect a route with a guard.
group: Recipes
order: 4
---

# Login flow with router guard

Protect a route with a guard.

## Goal

Protect a route with a guard.

## Final code

Complete files from `examples/docs/recipes/login-guard/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, createSignal, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const [signedIn, setSignedIn] = createSignal(false)
const router = createRouter({ initial: "/login" })

function Login() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Sign in</h1>
      <button onClick={() => { setSignedIn(true); router.navigate("/admin") }}>Sign in</button>
    </main>
  )
}

function Admin() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Admin</h1>
      <button onClick={() => setSignedIn(false)}>Sign out</button>
      <Link router={router} to="/login">Login</Link>
    </main>
  )
}

function App() {
  return (
    <Router
      router={router}
      routes={{ "/login": Login, "/admin": Admin }}
      guards={{ "/admin": () => (signedIn() ? true : "/login") }}
    />
  )
}

render(<App />)
```

[Native screenshot](./login-guard.png)

## Walkthrough

The `/admin` guard returns `/login` when signed out. Signing in navigates to `/admin`.

## Variations

Persist the signed-in flag and add a real login form.

## Limits

Route guards run during render. Keep the auth signal module-level.

## See also

- [Examples catalog](../start/first-app.md)
- [Limits](../limits.md)
