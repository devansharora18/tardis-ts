---
title: markSignal
description: Mark a callable getter as a signal so host bindings can recognise it.
group: API: scene
order: 10
---

# markSignal

Mark a callable getter as a signal so host bindings can recognise it.

## Signature

```ts
function markSignal<T extends object>(value: T): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `value` | `T` | — | — |

## Returns

`T`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
