Purpose: Apply bold, italic, or another run style to one UTF-16 range.
## Example
```tsx
import { applyMark, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const bold = applyMark(runs, 0, 5, { bold: true })
```
## Behaviour
The range splits runs at `start` and `end`, sets the patch fields, and merges adjacent runs with equal styles. Offsets count UTF-16 code units, the same unit the caret uses.
## See also
- [Rich text recipe](../../recipes/rich-note.md)
