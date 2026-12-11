---
title: FormFieldProps
description: `FormFieldProps` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# FormFieldProps

`FormFieldProps` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface FormFieldProps
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `label` | `MaybeGetter<string>` | Visible label. |
| `error`? | `MaybeGetter<string \| undefined>` | Validation message; shown only when present. |
| `hint`? | `MaybeGetter<string \| undefined>` | Helper text; hidden while an error is present. |
| `children`? | `unknown` | The control, usually `TextField`, `Select`, or `Checkbox`. |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
