import '@devansharora18/tardis-ts/web'
import { Dialog, render, TextField, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Dialog</h1>
      <button onClick={() => setOpen(true)}>Open settings</button>
      <Dialog open={open()} onClose={() => setOpen(false)} title="Settings" width={420}>
        <TextField value={name()} onChange={setName} placeholder="Your name" ariaLabel="Your name" />
        <button onClick={() => setOpen(false)}>Save</button>
      </Dialog>
    </main>
  )
}

render(<App />)
