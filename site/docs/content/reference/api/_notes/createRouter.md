Purpose: Create a path signal with navigate, back, forward, and optional browser history.
## Example
```ts
import { createRouter } from '@devansharora18/tardis-ts/scene'

const router = createRouter({ history: true })
router.navigate("/about")
console.log(router.path())
```
## Behaviour
`history: true` uses `window.history` and `popstate` on web. Without it, the router uses an in-memory stack.
`scrollRestoration` defaults to true in browsers.
## Mistakes
Wrong: create a new router on every render. Right: create it once at module scope or in a stable owner.
## See also
- [Routing](../../guides/routing.md)
