Purpose: Create a bare owner record for cleanup tracking.
## Example
```ts
import { createOwner, disposeOwner } from '@devansharora18/tardis-ts/scene'

const owner = createOwner()
disposeOwner(owner)
console.log(owner.disposed)
```
## Behaviour
Owners hold a list of cleanups and a disposed flag. `createRoot` creates one and runs the callback inside it; use this pair only when a host or test needs a manual scope.
## See also
- [createRoot](createRoot.md)
- [disposeOwner](disposeOwner.md)
