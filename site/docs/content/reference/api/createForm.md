---
title: createForm
description: Manage form values, validation, touched state, submit state, and reset.
group: API: scene
order: 10
---

# createForm

Manage form values, validation, touched state, submit state, and reset.

## Signature

```ts
function createForm<T extends Record<string, unknown>>(options: FormOptions<T>): Form<T>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `options` | `FormOptions<T>` | — | Initial values, validation, and submit handler. |

## Returns

`Form<T>`

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createForm, FormField, render, TextField } from '@devansharora18/tardis-ts/scene'

const form = createForm({
  initial: { email: "" },
  validate: (values) => (values.email.includes("@") ? {} : { email: "Enter an email" }),
  onSubmit: async (values) => { console.log(values) },
})

function App() {
  const email = form.field("email")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <FormField label="Email" error={() => email.error()}>
        <TextField value={email.value()} onChange={email.onChange} onBlur={email.onBlur} />
      </FormField>
      <button onClick={() => void form.submit()}>Save</button>
    </main>
  )
}

render(<App />)
```

## Behaviour

Validation runs on every value change. `submit` marks every field touched, validates, then calls `onSubmit`. `reset` restores the initial values.

## Mistakes

Wrong: put the form inside a dynamic list. Right: keep it outside rows that rebuild.

## See also

- [Forms](../../guides/forms.md)
- [FormField](../components/FormField.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts/scene`.
