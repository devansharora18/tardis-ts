Purpose: Replace a UTF-16 range with new text and a style.
## Example
```ts
import { insertText, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const next = insertText(runs, 5, 5, ",")
console.log(next)
```
## Behaviour
Removes `[start, end)`, inserts one run with `style`, then merges adjacent runs
with equal styles. An empty `text` deletes the range.
## See also
- [deleteRange](deleteRange.md)
