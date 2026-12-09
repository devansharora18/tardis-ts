Purpose: Mount a client scene over server-rendered markup and warn on text differences.
## Example
```ts
import { hydrate } from '@devansharora18/tardis-ts/ssr'
import { App } from './app'

hydrate(App, document.getElementById("app")!)
```
## Behaviour
Renders into a staging host, compares text, warns on mismatch, then moves the live tree into the container.
It is a verified remount, not node adoption.
## Mistakes
Wrong: expect streaming or data prefetch. Right: prefetch before rendering the server HTML.
## See also
- [SSR and hydration](../../guides/ssr-hydration.md)
