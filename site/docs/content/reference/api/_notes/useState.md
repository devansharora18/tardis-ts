Purpose: Store component state in a signal and return a callable value plus a setter.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </main>
  )
}

render(<App />)
```
## Behaviour
The value is callable and coerces to the current value. JSX unwraps it. The setter accepts a value or `(prev) => next`.
## Mistakes
Wrong: `setCount(count)` passes the getter object. Right: `setCount(count + 1)`.
## See also
- [Reactivity](../../concepts/reactivity.md)
- [Mental model](../../concepts/mental-model.md)
