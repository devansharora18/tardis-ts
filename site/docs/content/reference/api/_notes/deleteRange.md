Purpose: Remove a UTF-16 range and merge the neighbors.
## Example
```ts
import { deleteRange, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello world" }]
const next = deleteRange(runs, 5, 11)
console.log(next)
```
## Behaviour
Keeps the runs before `start` and after `end`, then merges adjacent runs with
equal styles. An empty or reversed range returns a copy of the input.
