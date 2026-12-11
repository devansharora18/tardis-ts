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
| `content` | `() => SceneNode \| null` | — |
| `fallback`? | `((error: Error, reset: () => void) => SceneNode) \| undefined` | — |
| `onError`? | `((error: Error) => void) \| undefined` | — |
| `onReset`? | `(() => void) \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/boundary.ts`. Package: `@devansharora18/tardis-ts/scene`.
