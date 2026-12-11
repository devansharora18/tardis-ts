---
title: createRouter
description: Create a path signal with navigate, back, forward, and optional browser history.
group: API: scene
order: 10
---

# createRouter

Create a path signal with navigate, back, forward, and optional browser history.

## Signature

```ts
function createRouter(options?: RouterOptions): Router
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `options`? | `RouterOptions` | `{}` | Initial path and history behavior. |

## Returns

`Router`

## Example

```ts
import { createRouter } from '@devansharora18/tardis-ts/scene'

const router = createRouter({ history: true })
router.navigate("/about")
console.log(router.path())
```

## Behaviour

`history: true` uses `window.history` and `popstate` on web. Without it, the router uses an in-memory stack.
`scrollRestoration` defaults to true in browsers.

## Mistakes

Wrong: create a new router on every render. Right: create it once at module scope or in a stable owner.

## See also

- [Routing](../../guides/routing.md)

Source: `src/scene/router.ts`. Package: `@devansharora18/tardis-ts/scene`.
