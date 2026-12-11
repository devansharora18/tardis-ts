Purpose: Read the style at one caret offset.
## Example
```ts
import { styleAt, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello", bold: true }]
const style = styleAt(runs, 5)
console.log(style.bold)
```
## Behaviour
At a boundary the previous run wins, so typing continues the style before the
caret. The returned object has no `text` field.
