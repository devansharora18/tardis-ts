Purpose: Read plain text from the clipboard or the in-memory fallback.
## Example
```ts
import { readClipboard, writeClipboard } from '@devansharora18/tardis-ts/scene'

writeClipboard("hello")
const text = readClipboard()
console.log(text)
```
## Behaviour
Asks the native host hook first, then returns the memory buffer. It does not read the browser clipboard directly. See the [clipboard guide](../../guides/clipboard.md).
## See also
- [writeClipboard](writeClipboard.md)
