---
title: getWebHost
description: Read the current DOM host, if one was created.
group: API: web
order: 10
---

# getWebHost

Read the current DOM host, if one was created.

## Signature

```ts
function getWebHost(): WebHost | null
```

## Parameters

This function takes no parameters.

## Returns

`WebHost | null`

## Example

```ts
import { getWebHost } from '@devansharora18/tardis-ts/web'

const host = getWebHost()
host?.dispose()
```

## Behaviour

Returns `null` until `createWebHost` or `installWebHost` runs. `dispose` is safe to call once.

## See also

- [createWebHost](createWebHost.md)

Source: `src/web/dom.ts`. Package: `@devansharora18/tardis-ts/web`.
