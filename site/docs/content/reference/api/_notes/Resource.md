Purpose: Hold async data with loading, error, refetch, and disposal.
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
