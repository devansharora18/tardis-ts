Purpose: Copy the runs between two UTF-16 offsets.
## Example
```ts
import { sliceRuns, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const part = sliceRuns(runs, 0, 5)
console.log(part)
```
## Behaviour
Offsets are UTF-16 code units. The range is clamped to the text, runs split at
the edges, and empty pieces are dropped.
## See also
- [applyMark](applyMark.md)
