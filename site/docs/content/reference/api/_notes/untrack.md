Purpose: Run a function without recording signal reads.
## Example
```ts
import { createSignal, createEffect, untrack } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
createEffect(() => {
  console.log("tracked", count())
  console.log("untracked", untrack(() => count()))
})
setCount(1)
```
## Behaviour
Reads inside `untrack` do not subscribe the surrounding effect. Use it for work that should not re-run on every dependency change.
## See also
- [createEffect](createEffect.md)
