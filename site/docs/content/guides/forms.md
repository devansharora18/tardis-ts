---
title: Forms
description: Build a validated form with createForm, TextField, and FormField.
group: Guides
order: 1
---

# Forms

This page builds a signup form with validation, submit state, and errors.

## Goal

Collect a name and email, validate them, show errors, and submit asynchronously.

## Final code

```tsx
import '@devansharora18/tardis-ts/web'
import {
  createForm,
  FormField,
  render,
  TextField,
  useState,
} from '@devansharora18/tardis-ts/scene'

type Values = { name: string; email: string }

function App() {
  const [sent, setSent] = useState(false)
  const form = createForm<Values>({
    initial: { name: '', email: '' },
    validate: (values) => {
      const errors: Partial<Record<keyof Values, string>> = {}
      if (!values.name.trim()) errors.name = 'Name is required'
      if (!values.email.includes('@')) errors.email = 'Enter a valid email'
      return errors
    },
    onSubmit: async (values) => {
      await new Promise((resolve) => setTimeout(resolve, 300))
      console.log('submitted', values)
      setSent(true)
    },
  })
  const name = form.field("name")
  const email = form.field("email")

  return (
    <main style={{ padding: 32, gap: 16, width: 420 }}>
      <h1>Sign up</h1>
      <FormField label="Name" error={() => name.error()}>
        <TextField
          value={name.value}
          onChange={name.onChange}
          onBlur={name.onBlur}
          placeholder="Ada Lovelace"
        />
      </FormField>
      <FormField label="Email" error={() => email.error()}>
        <TextField
          value={email.value}
          onChange={email.onChange}
          onBlur={email.onBlur}
          placeholder="ada@example.com"
        />
      </FormField>
      <button
        style={{ width: 160 }}
        onClick={() => void form.submit()}
        disabled={form.submitting()}
      >
        {form.submitting() ? 'Submitting...' : 'Create account'}
      </button>
      {form.submitError() ? <p>{form.submitError()?.message}</p> : null}
      {sent() ? <p>Welcome aboard.</p> : null}
    </main>
  )
}

render(<App />)
```

## Walkthrough

`createForm` owns values, touched, errors, submitting, submit errors, and reset.

`validate` runs on every value change. `onSubmit` runs only when validation passes.

`form.field("name")` returns `{ value, onChange, onBlur, error }`.

`TextField` is controlled with `value` and `onChange`.

`FormField` shows the label, the control, and the first error or hint.

## Variations

- `validateAsync` runs after sync validation. Return a map of errors.
- `onSubmitError` receives a thrown submit error.
- `form.reset()` clears values, touched, errors, and submit state.
- Use `form.values()` for a submit payload that is not in a field.

## Limits

- Fields are flat. Nested arrays and schema adapters are not implemented.
- There are no file, date, password, or autofill input types.
- Dynamic arrays rebuild. Do not put a form field inside a rebuilding list.

## See also

- [TextField](../reference/components/TextField.md)
- [Async data](async-data.md)
- [Accessibility](accessibility.md)
