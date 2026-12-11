---
title: FormFieldBinding
description: `FormFieldBinding` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# FormFieldBinding

`FormFieldBinding` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface FormFieldBinding<T, K extends keyof T>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `value` | `() => T[K]` | Current field value. |
| `onChange` | `(value: T[K]) => void` | Set the value and run synchronous validation. |
| `onBlur` | `() => void` | Mark the field touched. |
| `error` | `() => string \| undefined` | Validation message, present only after the field is touched. |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
