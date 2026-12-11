---
title: installWebHost
description: Start a DOM host unless one is already active.
group: API: web
order: 10
---

# installWebHost

Start a DOM host unless one is already active.

## Signature

```ts
function installWebHost(options?: WebHostOptions): WebHost | null
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `options`? | `WebHostOptions` | `{}` | — |

## Returns

`WebHost | null`

## Example

```ts
import { installWebHost } from '@devansharora18/tardis-ts/web'

const host = installWebHost()
host?.dispose()
```

## Behaviour

Returns `null` outside a browser or when another host already installed the flush hook. Importing `@devansharora18/tardis-ts/web` calls it for its side effect.

## See also

- [createWebHost](createWebHost.md)

Source: `src/web/dom.ts`. Package: `@devansharora18/tardis-ts/web`.
