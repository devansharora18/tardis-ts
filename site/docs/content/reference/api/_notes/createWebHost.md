Purpose: Create a DOM host and make it the current host.
## Example
```ts
import { createWebHost } from '@devansharora18/tardis-ts/web'

const container = document.getElementById('app')
if (container) {
  const host = createWebHost({ container })
  host.dispose()
}
```
## Behaviour
Disposes the previous current host, installs the flush hooks, and inserts the root container. `dispose` removes the nodes and the listeners.
## See also
- [Custom hosts](../../guides/custom-hosts.md)
