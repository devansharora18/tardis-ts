Purpose: Mount a client scene over server-rendered markup and warn on text differences.
## Example
```ts
import '@devansharora18/tardis-ts/web'
import { hydrate } from '@devansharora18/tardis-ts/ssr'
import { jsx } from '@devansharora18/tardis-ts/scene'

function App() {
  return jsx('main', {}, 'Hello')
}

hydrate(App, document.getElementById('app')!)
```
## Behaviour
Renders into a staging host, compares text, warns on mismatch, then moves the live tree into the container.
It is a verified remount, not node adoption.
## Mistakes
Wrong: expect streaming or data prefetch. Right: prefetch before rendering the server HTML.
## See also
- [SSR and hydration](../../guides/ssr-hydration.md)
