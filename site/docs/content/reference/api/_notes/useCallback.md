Purpose: Name a stable callback inside a component.
## Example
```tsx
import { render, useCallback } from '@devansharora18/tardis-ts/scene'

function App() {
  const log = useCallback(() => console.log("clicked"), [])
  return <button onClick={log}>Log</button>
}

render(<App />)
```
## Behaviour
Components run once, so the hook returns the same function. The dependency list is accepted for React-style call sites but does not reschedule anything.
## See also
- [useState](useState.md)
