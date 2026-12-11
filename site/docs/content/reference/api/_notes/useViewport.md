Purpose: Read the current viewport size.
## Example
```tsx
import { render, useViewport } from '@devansharora18/tardis-ts/scene'

function App() {
  const { width, height } = useViewport()
  return <h1>{width} x {height}</h1>
}

render(<App />)
```
## Behaviour
Returns two getters. The web host updates them on resize; native uses the window size or the preset. See the [viewport guide](../../guides/viewport.md).
## See also
- [setViewport](setViewport.md)
