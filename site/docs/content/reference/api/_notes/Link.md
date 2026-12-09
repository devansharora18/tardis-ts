Purpose: Render a focusable link that navigates a router.
## Example
```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render } from '@devansharora18/tardis-ts/scene'

const router = createRouter()
render(<Link router={router} to="/about">About</Link>)
```
## Behaviour
Click calls `router.navigate(to)`. The node is a span with `role="link"` and `tabIndex=0`, not an `<a>`.
## Mistakes
Wrong: use `href`. Right: use `to` and a router.
## See also
- [Routing](../../guides/routing.md)
- [Link component](../components/Link.md)
