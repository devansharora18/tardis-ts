---
title: Custom hosts
description: Apply the patch stream and send events from your own runtime.
group: Guides
order: 16
---

# Custom hosts

The scene runtime talks to a host through three globals. A host applies JSON
patches and reports input back as events. The web and native hosts use the same
contract.

## Contract

| Global | Direction | Shape |
|---|---|---|
| `__tardis_ts_flush(json)` | runtime to host | `{ v: 0, frame, ops }` |
| `__tardis_ts_flush_patch(json)` | runtime to host | optional fast path, same patch |
| `__tardis_ts_event(json)` | host to runtime | one `SceneEvent` |

Install `__tardis_ts_flush` before the first `render`. The runtime looks the
function up on every flush, so replacing it later also works.

```ts
import { jsx, render } from '@devansharora18/tardis-ts/scene'

type Patch = { frame: number; ops: Array<{ op: string; id?: number; value?: string }> }

const host = globalThis as unknown as Record<string, unknown>
host['__tardis_ts_flush'] = (json: string): void => {
  const patch = JSON.parse(json) as Patch
  console.log(`frame ${patch.frame}: ${patch.ops.length} ops`)
}

render(jsx('main', {}, 'Hello host'))
```

`render` returns a handle with `dispose()` and `root`. Dispose to stop effects and
send the destroy ops.

## Sending events

Serialize one event and call the event hook. This is a key press on the focused
node:

```ts
const host = globalThis as unknown as Record<string, unknown>
const send = host['__tardis_ts_event'] as ((json: string) => void) | undefined

send?.(
  JSON.stringify({
    type: 'key',
    phase: 'down',
    key: 'Enter',
    mods: { ctrl: false, shift: false, alt: false, meta: false },
  })
)
```

Patch ops and event shapes are listed in the [patch protocol](../reference/patch-protocol.md).
A patch applies whole or not at all; on a decode error keep the last good tree.

## Reference hosts

- `WebHost` in `@devansharora18/tardis-ts/web` maps ops to DOM nodes and listens
  for DOM events. `createWebHost`, `installWebHost`, and `getWebHost` manage one
  current host.
- `StringHost` in `@devansharora18/tardis-ts/ssr` builds HTML strings.
- `renderToString` swaps the flush hook for a `StringHost` and restores it.

```ts
import { render } from '@devansharora18/tardis-ts/scene'
import { createWebHost } from '@devansharora18/tardis-ts/web'

const container = document.getElementById('app')
if (container) {
  createWebHost({ container })
  render(() => 'Hello')
}
```

## Limits

- There is no host interface type package yet; the contract is the globals and the
  patch protocol.
- The fast path is optional. A host that implements only `__tardis_ts_flush` gets
  every patch.

## See also

- [Patch protocol](../reference/patch-protocol.md)
- [WebHost](../reference/api/WebHost.md)
- [SSR and hydration](ssr-hydration.md)
