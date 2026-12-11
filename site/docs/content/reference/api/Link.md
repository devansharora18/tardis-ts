---
title: Link
description: Render a focusable link that navigates a router.
group: API: scene
order: 10
---

# Link

Render a focusable link that navigates a router.

## Signature

```ts
function Link(props: LinkProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `props` | `LinkProps` | — | — |

## Returns

`SceneNode`

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render } from '@devansharora18/tardis-ts/scene'

const router = createRouter()
render(<Link router={router} to="/about">About</Link>)
```

## Behaviour

Click calls `router.navigate(to)`. The node is a span with `role="link"` and `tabIndex=0`, not an `<a>`.

## Mistakes

Wrong: use `href`. Right: use `to` and a router.

## See also

- [Routing](../../guides/routing.md)
- [Link component](../components/Link.md)

Source: `src/scene/router.ts`. Package: `@devansharora18/tardis-ts/scene`.
