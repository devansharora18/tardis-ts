---
title: Dialog with focus trap
description: Open a modal and keep focus inside it.
group: Recipes
order: 8
---

# Dialog with focus trap

Open a modal and keep focus inside it.

## Goal

Open a modal and keep focus inside it.

## Final code

Complete files from `examples/docs/recipes/dialog/`.

`app.tsx`:

```tsx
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
        <TextField value={name} onChange={setName} placeholder="Your name" ariaLabel="Your name" />
        <button onClick={() => setOpen(false)}>Save</button>
      </Dialog>
    </main>
  )
}

render(<App />)
```

[Native screenshot](./dialog.png)

## Walkthrough

`Dialog` traps Tab, closes on Escape, and restores focus.

## Variations

Add a form inside the dialog and submit on Enter.

## Limits

Overlays are clipped by ancestors with `overflow: hidden`.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
