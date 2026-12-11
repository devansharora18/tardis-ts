---
title: MutationOptions
description: `MutationOptions` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# MutationOptions

`MutationOptions` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface MutationOptions<TInput, TOutput>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `onSuccess`? | `((value: TOutput, input: TInput) => void) \| undefined` | — |
| `onError`? | `((error: Error, input: TInput) => void) \| undefined` | — |
| `initial`? | `TOutput \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/mutation.ts`. Package: `@devansharora18/tardis-ts/scene`.
