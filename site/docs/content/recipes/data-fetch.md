---
title: Data fetching
description: Load data with `createResource`, refetch, and abort.
group: Recipes
order: 11
---

# Data fetching

Load data with `createResource`, refetch, and abort.

## Goal

Load data with `createResource`, refetch, and abort.

## Final code

Complete files from `examples/docs/recipes/data-fetch/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { createResource, render } from '@devansharora18/tardis-ts/scene'

type User = { id: number; name: string }

const USERS: User[] = [
  { id: 1, name: "Ada Lovelace" },
  { id: 2, name: "Alan Turing" },
]

function App() {
  const users = createResource<User[]>((signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) reject(new Error("Aborted"))
      else resolve(USERS)
    }),
  )
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Users</h1>
      <button onClick={() => users.refetch()}>Refetch</button>
      {users.loading() ? <p>Loading...</p> : null}
      {users.error() ? <p>{users.error()?.message}</p> : null}
      {(users.data() ?? []).map((user) => <p key={user.id}>{user.name}</p>)}
    </main>
  )
}

render(<App />)
```

[Native screenshot](./data-fetch.png)

## Walkthrough

The fetcher receives an `AbortSignal`. `refetch` aborts the previous request. Last request wins.

## Variations

Replace the static users with `fetch`.

## Limits

No Suspense or shared cache.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
