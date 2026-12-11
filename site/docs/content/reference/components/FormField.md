---
title: FormField
description: Render a label, control, and error or hint.
group: Components
order: 29
---

# FormField

This page renders a label, control, and error or hint.

## Signature

```ts
FormField(props: FormFieldProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `label` | `MaybeGetter<string>` | `''` | Visible label. |
| `error`? | `MaybeGetter<string \| undefined>` | `undefined` | Validation message; shown only when present. |
| `hint`? | `MaybeGetter<string \| undefined>` | `undefined` | Helper text; hidden while an error is present. |
| `children`? | `unknown` | — | The control, usually `TextField`, `Select`, or `Checkbox`. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { createForm, FormField, render, TextField } from '@devansharora18/tardis-ts/scene'

const form = createForm({
  initial: { name: "" },
  validate: (values) => (values.name ? {} : { name: "Name is required" }),
})

function App() {
  const name = form.field("name")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <FormField label="Name" error={() => name.error()}>
        <TextField value={name.value} onChange={name.onChange} onBlur={name.onBlur} />
      </FormField>
    </main>
  )
}

render(<App />)
```

## Behaviour

The field renders a `<label>` and the control. It shows `error` when present, otherwise `hint`.
The error is read inside a dynamic region, so it updates.

## Native vs web

The label and messages are text nodes on both hosts. Web renders a real `<label>`; native maps it to a label role.

## Mistakes

Both `error={name.error}` and `error={name.error()}` work; the component unwraps a getter.
Prefer `error={name.error}` so the message follows the field state.

## See also

- [Forms](../../guides/forms.md)
- [createForm](../api/createForm.md)
