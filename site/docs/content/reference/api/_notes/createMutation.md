Purpose: Run an async mutation with loading, error, latest-call-wins, and abort.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { createMutation, render } from '@devansharora18/tardis-ts/scene'

const save = createMutation((name: string, signal) =>
  fetch("/api/users", { method: "POST", body: name, signal }).then((r) => r.json()),
)

function App() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <button onClick={() => void save.mutate("Ada")}>Save</button>
      {save.loading() ? <p>Saving...</p> : null}
      {save.error() ? <p>{save.error()?.message}</p> : null}
    </main>
  )
}

render(<App />)
```
## Behaviour
`mutate` starts idle, aborts the previous call, and ignores older results. `reset` returns to the initial state.
## Mistakes
Wrong: call `mutate` before the owner is created. Right: call it from an event handler.
## See also
- [Async data](../../guides/async-data.md)
