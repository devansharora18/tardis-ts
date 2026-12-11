---
title: Form
description: Hold form values, errors, touched state, and submit state.
group: API: scene
order: 10
---

# Form

Hold form values, errors, touched state, and submit state.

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

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createForm, render } from '@devansharora18/tardis-ts/scene'

const form = createForm({
  initial: { email: "" },
  validate: (values) => (values.email ? {} : { email: "Enter an email" }),
  onSubmit: async () => {},
})

function App() {
  return (
    <button onClick={() => void form.submit()}>
      {form.submitting() ? "Saving" : form.errors().email ?? "Save"}
    </button>
  )
}

render(<App />)
```

## Behaviour

`setValue` and `blur` run synchronous validation. `submit` marks every field
touched, validates, runs async validation, then calls `onSubmit`. `errors` keeps
messages for untouched fields; `field(key).error` hides them until touched.
`reset` restores the initial values and clears errors and submit state.

## See also

- [createForm](createForm.md)
- [Forms](../../guides/forms.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
