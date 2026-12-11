---
title: useRef
description: Mutable box that survives updates without triggering a render.
group: API: scene
order: 10
---

# useRef

Mutable box that survives updates without triggering a render.

## Signature

```ts
function useRef<T>(initial: T): { current: T; }
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `initial` | `T` | — | — |

## Returns

`{ current: T; }`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
