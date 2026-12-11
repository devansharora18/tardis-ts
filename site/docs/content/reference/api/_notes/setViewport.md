Purpose: Set the viewport size used by layout and responsive code.
## Example
```ts
import { setViewport } from '@devansharora18/tardis-ts/scene'

setViewport(1024, 768)
```
## Behaviour
Rounds the values and ignores zero or negatives. The web host also calls it from its resize listener.
## See also
- [useViewport](useViewport.md)
