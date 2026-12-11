Purpose: Copy plain text to the clipboard and the in-memory fallback.
## Example
```ts
import { readClipboard, writeClipboard } from '@devansharora18/tardis-ts/scene'

writeClipboard("hello")
console.log(readClipboard())
```
## Behaviour
Stores the text in memory, calls the native hook, then `navigator.clipboard.writeText`. A denied permission is ignored. See the [clipboard guide](../../guides/clipboard.md).
## See also
- [readClipboard](readClipboard.md)
