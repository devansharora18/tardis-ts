---
title: Resource
description: Hold async data with loading, error, refetch, and disposal.
group: API: scene
order: 10
---

# Resource

Hold async data with loading, error, refetch, and disposal.

## Signature

```ts
interface Resource<T>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `data` | `() => T \| undefined` | Latest resolved value, or `initial` before the first response. |
| `error` | `() => Error \| undefined` | Last error. Cleared when a new request starts. |
| `loading` | `() => boolean` | True while a request is in flight. |
| `refetch` | `() => void` | Abort the active request and start again. |
| `dispose` | `() => void` | Abort and stop state updates. Registered with the owner. |

## Example

```tsx
import { createResource, render } from '@devansharora18/tardis-ts/scene'

const user = createResource(async (signal) => {
  const response = await fetch('/api/user', { signal })
  return (await response.json()) as { name: string }
})

function App() {
  const error = user.error()
  return (
    <main style={{ padding: 32, gap: 8 }}>
      <p>{user.loading() ? "Loading" : user.data()?.name ?? "No data"}</p>
      {error ? <p>{error.message}</p> : null}
      <button onClick={() => user.refetch()}>Retry</button>
    </main>
  )
}

render(<App />)
```

## Behaviour

`createResource` starts one request when it is created. `refetch` aborts the active request and starts another. A response from an older request is ignored. `dispose` aborts the request and stops state writes; it is registered with the owner.

## Native vs web

The fetcher receives the host's `AbortSignal`. Both targets provide `AbortController`.

## See also

- [Async data](../../guides/async-data.md)

Source: `src/scene/resource.ts`. Package: `@devansharora18/tardis-ts/scene`.
