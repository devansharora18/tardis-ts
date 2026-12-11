Purpose: Return the start and end of the word around an offset.
## Example
```ts
import { wordRangeAt } from '@devansharora18/tardis-ts/scene'

const [from, to] = wordRangeAt("Hello world", 8)
console.log(from, to)
```
## Behaviour
Equivalent to `[wordStart(text, offset), wordEnd(text, offset)]`. Use it for
double-click selection and word-wise delete.
## See also
- [wordStart](wordStart.md)
- [wordEnd](wordEnd.md)
