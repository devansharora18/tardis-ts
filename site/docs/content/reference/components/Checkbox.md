---
title: Checkbox
description: Toggle a boolean with a labelled checkbox.
group: Components
order: 22
---

# Checkbox

This page toggles a boolean with a labelled checkbox.

## Signature

```ts
Checkbox(props: CheckboxProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `checked` | `MaybeGetter<boolean>` | `false` | Current value. |
| `onChange`? | `((checked: boolean) => void)` | — | Called on toggle. |
| `label`? | `MaybeGetter<string>` | `""` | Visible label and default accessible name. |
| `ariaLabel`? | `MaybeGetter<string>` | — | Override the accessible name. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { Checkbox, render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [on, setOn] = useState(false)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <Checkbox checked={on()} onChange={setOn} label="Send updates" />
      <p>{on() ? "On" : "Off"}</p>
    </main>
  )
}

render(<App />)
```

## Behaviour

The checkbox has `role="checkbox"` and `aria-checked`. Enter and Space toggle it.
Clicking the label toggles it.

## Native vs web

Both hosts draw the same 18px box. Web applies ARIA; native exports the role and state to AccessKit.

## Mistakes

Both `checked={on}` and `checked={on()}` work; the component unwraps a getter.
Prefer `checked={on}` so the box follows the signal.

## See also

- [Forms](../../guides/forms.md)
