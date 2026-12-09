Purpose: Mount a scene into the current host.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>{count}</button>
}

render(<App />)
```
## Behaviour
`render` creates a root, mounts the tree, and flushes a patch. It returns `{ root, dispose }`. Call `dispose` to tear down.
## Mistakes
Wrong: call `render` in every component. Right: call it once in the entry.
## See also
- [First app](../../start/first-app.md)
