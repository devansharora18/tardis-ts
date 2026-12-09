Purpose: Create a signal outside a component.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { createSignal, render } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)

function App() {
  return <button onClick={() => setCount(count() + 1)}>Count: {count}</button>
}

render(<App />)
```
## Behaviour
The getter tracks the current observer. The setter accepts a value or updater. Dispose owners clean up subscriptions.
## Mistakes
Wrong: read the signal once in the component body. Right: read it in JSX or an effect.
## See also
- [Reactivity](../../concepts/reactivity.md)
