Purpose: Run an async action with loading, error, latest-call-wins, and disposal.
## Example
```tsx
import { createMutation, render } from '@devansharora18/tardis-ts/scene'

const save = createMutation(async (text: string) => {
  const response = await fetch('/api/notes', { method: 'POST', body: text })
  return (await response.json()) as { id: number }
})

function App() {
  const error = save.error()
  const saved = save.data()
  return (
    <main style={{ padding: 32, gap: 8 }}>
      <button onClick={() => void save.mutate('hello')} disabled={save.loading()}>Save</button>
      {error ? <p>{error.message}</p> : null}
      {saved ? <p>Saved {saved.id}</p> : null}
    </main>
  )
}

render(<App />)
```
## Behaviour
Each `mutate` call starts a request. A newer call makes an older result stale, so only the latest updates `data`, `error`, and `loading`. `reset` clears those signals. `dispose` aborts the active request.
## Mistakes
Wrong: await `mutate` and ignore `error()`. Right: render `error()` and let the latest call own the state.
## See also
- [Async data](../../guides/async-data.md)
