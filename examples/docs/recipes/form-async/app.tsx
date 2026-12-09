import '@devansharora18/tardis-ts/web'
import { createForm, FormField, render, TextField } from '@devansharora18/tardis-ts/scene'

type Values = { name: string; email: string }

const form = createForm<Values>({
  initial: { name: '', email: '' },
  validate: (values) => {
    const errors: Partial<Record<keyof Values, string>> = {}
    if (!values.name.trim()) errors.name = 'Name is required'
    if (!values.email.includes('@')) errors.email = 'Enter an email'
    return errors
  },
  validateAsync: async (values) => {
    await Promise.resolve()
    return values.email.endsWith('@blocked.com') ? { email: 'This domain is blocked' } : {}
  },
  onSubmit: async (values) => {
    await Promise.resolve(values)
  },
})

function App() {
  const name = form.field("name")
  const email = form.field("email")
  return (
    <main style={{ padding: 32, gap: 12, width: 420 }}>
      <h1>Sign up</h1>
      <FormField label="Name" error={() => name.error()}>
        <TextField value={name.value} onChange={name.onChange} onBlur={name.onBlur} />
      </FormField>
      <FormField label="Email" error={() => email.error()}>
        <TextField value={email.value} onChange={email.onChange} onBlur={email.onBlur} />
      </FormField>
      <button onClick={() => void form.submit()} disabled={form.submitting()}>
        {form.submitting() ? "Checking..." : "Create account"}
      </button>
      {form.submitted() ? <p>Account created.</p> : null}
    </main>
  )
}

render(<App />)
