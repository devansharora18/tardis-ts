Purpose: Create a lazy derived signal outside a component.
## Example
```ts
import { createMemo, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(1)
const double = createMemo(() => count() * 2)
console.log(double())
```
## Behaviour
The memo tracks reads and caches the value. It recomputes when a dependency changes.
## Mistakes
Wrong: call `double()` inside another memo without tracking. Right: read it normally; the dependency is tracked.
## See also
- [Reactivity](../../concepts/reactivity.md)
