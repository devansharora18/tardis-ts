Purpose: Normalize JSX text the way the compiler does.
## Example
```ts
import { cleanJsxText } from '@devansharora18/tardis-ts/compiler'

const text = cleanJsxText("\n  Hello\n  world\n")
console.log(text)
```
## Behaviour
Collapses runs of spaces and newlines to one space, drops a leading and trailing newline space, and returns an empty string for whitespace-only input.
## See also
- [Compiler and bundler](../../reference/compiler.md)
