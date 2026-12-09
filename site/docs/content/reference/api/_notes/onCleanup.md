Purpose: Register a cleanup function for the current owner.
## Example
```ts
import { createRoot, onCleanup } from '@devansharora18/tardis-ts/scene'

const dispose = createRoot((dispose) => {
  onCleanup(() => console.log("cleaned"))
  return dispose
})
dispose()
```
## Behaviour
Cleanups run when the owner is disposed. Dynamic regions and components own their effects.
## Mistakes
Wrong: register cleanup after the owner is gone. Right: call `onCleanup` during setup.
## See also
- [Reactivity](../../concepts/reactivity.md)
