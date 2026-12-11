---
title: Dialog
description: Show a modal panel with a focus trap and Escape handling.
group: Components
order: 27
---

# Dialog

This page shows a modal panel with a focus trap and Escape handling.

## Signature

```ts
Dialog(props: DialogProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `open` | `MaybeGetter<boolean>` | `false` | Visibility. |
| `onClose` | `() => void` | — | Escape or overlay close. |
| `title`? | `MaybeGetter<string>` | `'Dialog'` | Header text. |
| `width`? | `MaybeGetter<number>` | `420` | Panel width. |
| `children`? | `unknown[]` | — | Panel content. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { Dialog, render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [open, setOpen] = useState(false)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <button onClick={() => setOpen(true)}>Open</button>
      <Dialog
        open={open()}
        onClose={() => setOpen(false)}
        title="Settings"
        width={420}
      >
        <p>Dialog content</p>
        <button onClick={() => setOpen(false)}>Close</button>
      </Dialog>
    </main>
  )
}

render(<App />)
```

## Behaviour

The dialog stays mounted while closed. Opening traps Tab, focuses the first tabbable control, and saves the previous focus.
Escape calls `onClose`. Closing restores the previous focus.

The panel is in the scene tree. It is clipped by ancestors with `overflow: hidden`.

## Native vs web

Both hosts use the same focus trap. Web applies `aria-modal` and roles; native exports roles and focus to AccessKit.

## Mistakes

Both `open={open}` and `open={open()}` work; the component unwraps a getter.
Prefer `open={open}` so the dialog follows the signal.

Wrong: build a custom overlay and forget focus restoration. Right: use `Dialog`.

## See also

- [Events and focus](../../concepts/events-focus.md)
- [Accessibility](../../guides/accessibility.md)
