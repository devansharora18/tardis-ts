Purpose: Read the current DOM host, if one was created.
## Example
```ts
import { getWebHost } from '@devansharora18/tardis-ts/web'

const host = getWebHost()
host?.dispose()
```
## Behaviour
Returns `null` until `createWebHost` or `installWebHost` runs. `dispose` is safe to call once.
## See also
- [createWebHost](createWebHost.md)
