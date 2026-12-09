Purpose: Create a scene node from a tag or component.
## Example
```tsx
import { jsx, render } from '@devansharora18/tardis-ts/scene'

render(jsx("h1", {}, "Hello"))
```
## Behaviour
The compiler emits `jsx` calls. You normally write JSX instead. Components are functions called once.
## Mistakes
Wrong: use `jsx` with an unknown tag. Right: use a supported tag or a component.
## See also
- [Rendering](../../concepts/rendering.md)
