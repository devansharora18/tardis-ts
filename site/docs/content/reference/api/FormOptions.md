---
title: FormOptions
description: `FormOptions` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# FormOptions

`FormOptions` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface FormOptions<T extends Record<string, unknown>>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `initial` | `T` | — |
| `validate`? | `((values: T) => FormErrors<T>) \| undefined` | — |
| `validateAsync`? | `((values: T) => Promise<FormErrors<T>>) \| undefined` | Runs after sync validation passes, before `onSubmit`. |
| `onSubmit`? | `((values: T) => void \| Promise<void>) \| undefined` | — |
| `onSubmitError`? | `((error: Error) => void) \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
