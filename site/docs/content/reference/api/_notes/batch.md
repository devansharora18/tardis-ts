Purpose: Group signal writes so effects run once.
## Example
```ts
import { batch, createSignal } from '@devansharora18/tardis-ts/scene'

const [a, setA] = createSignal(0)
const [b, setB] = createSignal(0)
batch(() => { setA(1); setB(2) })
```
## Behaviour
Effects flush once when the outermost batch ends.
## Mistakes
Wrong: call `flushNow()` inside a batch. Right: let the batch flush.
## See also
- [Reactivity](../../concepts/reactivity.md)
