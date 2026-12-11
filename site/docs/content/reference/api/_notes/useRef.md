Purpose: Hold a mutable value across updates without tracking it.
## Example
```tsx
import { render, useRef } from '@devansharora18/tardis-ts/scene'

function App() {
  const clicks = useRef(0)
  return (
    <button onClick={() => { clicks.current += 1 }}>Clicked {clicks.current}</button>
  )
}

render(<App />)
```
## Behaviour
Returns `{ current }`. Mutating `current` does not update the scene; pair it with a signal when the view must change.
## See also
- [useState](useState.md)
