---
title: Master-detail routes
description: Show a list and a `:param` detail route.
group: Recipes
order: 5
---

# Master-detail routes

Show a list and a `:param` detail route.

## Goal

Show a list and a `:param` detail route.

## Final code

Complete files from `examples/docs/recipes/master-detail/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const PEOPLE = [
  { id: "1", name: "Ada Lovelace", role: "Mathematician" },
  { id: "2", name: "Alan Turing", role: "Computer scientist" },
  { id: "3", name: "Grace Hopper", role: "Rear admiral" },
]

const router = createRouter({ initial: "/people" })

function List() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>People</h1>
      {PEOPLE.map((person) => (
        <Link key={person.id} router={router} to={`/people/${person.id}`}>{person.name}</Link>
      ))}
    </main>
  )
}

function Detail(params: { id: string }) {
  const person = PEOPLE.find((item) => item.id === params.id)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <Link router={router} to="/people">Back</Link>
      <h1>{person?.name ?? "Unknown"}</h1>
      <p>{person?.role ?? ""}</p>
    </main>
  )
}

function App() {
  return (
    <Router
      router={router}
      routes={{ "/people": List, "/people/:id": (params) => <Detail id={params.id!} /> }}
    />
  )
}

render(<App />)
```

[Native screenshot](./master-detail.png)

## Walkthrough

The list links to `/people/1`. The route renderer receives `{ id }` and looks up the person.

## Variations

Add edit routes or a back button.

## Limits

Routes match in insertion order. No nested layouts.

## See also

- [Examples catalog](../start/first-app.md)
- [Limits](../limits.md)
