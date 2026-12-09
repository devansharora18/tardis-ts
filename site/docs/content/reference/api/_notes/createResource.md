Purpose: Fetch async data with loading, error, refetch, abort, and last-request-wins.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { createResource, render } from '@devansharora18/tardis-ts/scene'

function App() {
  const users = createResource((signal) =>
    fetch("/api/users", { signal }).then((response) => response.json()),
  )
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <button onClick={() => users.refetch()}>Refetch</button>
      {users.loading() ? <p>Loading...</p> : null}
      {users.error() ? <p>{users.error()?.message}</p> : null}
      <pre>{JSON.stringify(users.data(), null, 2)}</pre>
    </main>
  )
}

render(<App />)
```
## Behaviour
The fetcher runs immediately. `refetch` aborts the previous request. A stale response is ignored. `dispose` aborts and stops writes.
## Mistakes
Wrong: expect a manual `start`. Right: the resource starts on creation.
## See also
- [Async data](../../guides/async-data.md)
