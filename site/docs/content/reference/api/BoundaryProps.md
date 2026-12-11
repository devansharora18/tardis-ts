---
title: BoundaryProps
description: `BoundaryProps` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# BoundaryProps

`BoundaryProps` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface BoundaryProps
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `content` | `() => SceneNode \| null` | Renders the protected subtree. Errors thrown here are caught. |
| `fallback`? | `((error: Error, reset: () => void) => SceneNode) \| undefined` | Renders the error state. Receives the error and a reset callback. |
| `onError`? | `((error: Error) => void) \| undefined` | Called when the boundary catches an error. |
| `onReset`? | `(() => void) \| undefined` | Called after `reset` clears the error. |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/boundary.ts`. Package: `@devansharora18/tardis-ts/scene`.
