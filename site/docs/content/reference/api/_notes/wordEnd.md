Purpose: Find the end of the word at an offset.
## Example
```ts
import { wordEnd } from '@devansharora18/tardis-ts/scene'

const end = wordEnd("Hello world", 0)
console.log(end)
```
## Behaviour
Skips non-word characters first, then walks forward over the word. The offset is
clamped to the text.
