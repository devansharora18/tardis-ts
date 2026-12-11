---
title: useCallback
description: Stable callback; components run once, so this is the function itself.
group: API: scene
order: 10
---

# useCallback

Stable callback; components run once, so this is the function itself.

## Signature

```ts
function useCallback<T extends (...args: never[]) => unknown>(callback: T, _deps?: readonly unknown[]): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `callback` | `T` | — | — |
| `_deps` | `readonly unknown[] \| undefined` | — | — |

## Returns

`T`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
