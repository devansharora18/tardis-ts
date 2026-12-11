Purpose: Concatenate the text of every run, ignoring styles.
## Example
```ts
import { runsText, type RichRun } from '@devansharora18/tardis-ts/scene'

const runs: RichRun[] = [{ text: "Hello " }, { text: "world", bold: true }]
const text = runsText(runs)
console.log(text)
```
## Behaviour
Joins `run.text` in order. Styles, caret, and anchor do not affect the result.
## See also
- [Rich text recipe](../../recipes/rich-note.md)
