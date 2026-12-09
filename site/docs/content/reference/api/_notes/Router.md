Purpose: Render the route that matches the router path.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, render, Router } from '@devansharora18/tardis-ts/scene'

const router = createRouter()
const routes = { "/": () => <h1>Home</h1> }

render(<Router router={router} routes={routes} />)
```
## Behaviour
Routes match in insertion order. Guards can block or redirect. Lazy loaders resolve once and cache.
## Mistakes
Wrong: pass `router` as a state getter. Right: pass the router object.
## See also
- [Routing](../../guides/routing.md)
- [Router component](../components/Router.md)
