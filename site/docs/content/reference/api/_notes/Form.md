Purpose: Hold form values, errors, touched state, and submit state.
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
