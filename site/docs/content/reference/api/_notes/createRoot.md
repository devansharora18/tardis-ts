Purpose: Create an owner scope and a dispose function.
## Example
```ts
import { createEffect, createRoot, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
const dispose = createRoot((dispose) => {
  createEffect(() => console.log(count()))
  return dispose
})
setCount(1)
dispose()
```
## Behaviour
Effects created inside the callback belong to the root. Calling `dispose` runs their cleanups in reverse order. `render` uses one root per app.
## See also
- [createOwner](createOwner.md)
- [onCleanup](onCleanup.md)
