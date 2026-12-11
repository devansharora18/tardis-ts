Purpose: Read the clipboard and hand the text to a callback.
## Example
```ts
import { pasteClipboard } from '@devansharora18/tardis-ts/scene'

pasteClipboard((text) => console.log(text))
```
## Behaviour
Uses the native hook, then `navigator.clipboard.readText`, then the memory buffer. The callback runs once per paste.
## See also
- [readClipboard](readClipboard.md)
