---
title: VirtualListProps
description: `VirtualListProps` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# VirtualListProps

`VirtualListProps` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface VirtualListProps<T>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `items` | `MaybeGetter<T[]>` | — |
| `rowHeight` | `MaybeGetter<number>` | — |
| `height` | `MaybeGetter<number>` | — |
| `renderRow` | `(item: T, index: number) => SceneNode` | — |
| `overscan`? | `MaybeGetter<number> \| undefined` | — |
| `scrollTop`? | `MaybeGetter<number> \| undefined` | Controlled scroll offset. When omitted the list manages its own. |
| `onScroll`? | `((value: number) => void) \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/virtual.ts`. Package: `@devansharora18/tardis-ts/scene`.
