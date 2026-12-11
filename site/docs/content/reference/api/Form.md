---
title: Form
description: `Form` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# Form

`Form` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface Form<T extends Record<string, unknown>>
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `values` | `() => T` | Current values. |
| `errors` | `() => FormErrors<T>` | Validation errors for every field, including untouched ones. |
| `touched` | `() => Partial<Record<keyof T, boolean>>` | Fields that were blurred or submitted. |
| `submitting` | `() => boolean` | True while `submit` waits for `onSubmit`. |
| `submitted` | `() => boolean` | True after the first submit. |
| `submitError` | `() => Error \| undefined` | Error thrown by `onSubmit`, if any. |
| `setValue` | `<K extends keyof T>(key: K, value: T[K]) => void` | Set one value and run synchronous validation. |
| `blur` | `(key: keyof T) => void` | Mark one field touched and validate it. |
| `submit` | `() => Promise<void>` | Mark every field touched, validate, then call `onSubmit`. |
| `reset` | `() => void` | Restore initial values and clear errors, touched, and submit state. |
| `field` | `<K extends keyof T>(key: K) => FormFieldBinding<T, K>` | Binding for one field, ready for `FormField`. |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
