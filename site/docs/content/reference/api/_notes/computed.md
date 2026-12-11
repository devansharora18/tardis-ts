Purpose: Cache a derived value and recompute it only when a dependency changes.
## Example
```ts
import { computed, createSignal } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(1)
const double = computed(() => count() * 2)
console.log(double.get())
setCount(2)
console.log(double.get())
```
## Behaviour
Lazy: the function runs on the first `get`, then again after a tracked signal changes. `dispose` stops future updates.
## See also
- [createMemo](createMemo.md)
- [Reactivity](../../concepts/reactivity.md)
