Purpose: Create a reactive region that re-evaluates a function.
## Example
```tsx
import { createSignal, dynamic, jsx } from '@devansharora18/tardis-ts/scene'

const [count] = createSignal(0)
jsx("p", {}, "Count: ", dynamic(() => count()))
```
## Behaviour
The function runs in an effect. Its result is reconciled. Each evaluation owns its effects.
## Mistakes
Wrong: call `dynamic` inside an event handler. Right: use it as a child or return value.
## See also
- [Rendering](../../concepts/rendering.md)
