---
title: watch
description: `watch` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# watch

`watch` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
function watch<T>(source: () => T, cb: (next: T, prev: T) => void, opts?: { immediate?: boolean; }): () => void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `source` | `() => T` | — | — |
| `cb` | `(next: T, prev: T) => void` | — | — |
| `opts` | `{ immediate?: boolean; } \| undefined` | — | — |

## Returns

`() => void`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
