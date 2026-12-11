Purpose: Start a DOM host unless one is already active.
## Example
```ts
import { installWebHost } from '@devansharora18/tardis-ts/web'

const host = installWebHost()
host?.dispose()
```
## Behaviour
Returns `null` outside a browser or when another host already installed the flush hook. Importing `@devansharora18/tardis-ts/web` calls it for its side effect.
## See also
- [createWebHost](createWebHost.md)
