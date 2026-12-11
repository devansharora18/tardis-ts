Purpose: Find the start of the word before an offset.
## Example
```ts
import { wordStart } from '@devansharora18/tardis-ts/scene'

const start = wordStart("Hello world", 8)
console.log(start)
```
## Behaviour
Skips trailing non-word characters, then walks back over the word. The offset is
clamped to the text. A caret at offset 0 returns 0.
