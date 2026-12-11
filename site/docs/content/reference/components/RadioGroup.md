---
title: RadioGroup
description: Choose one option from a group with roving focus.
group: Components
order: 24
---

# RadioGroup

This page chooses one option from a group with roving focus.

## Signature

```ts
RadioGroup(props: RadioGroupProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `value` | `MaybeGetter<string>` | `''` | Selected value. |
| `options` | `MaybeGetter<RadioOption[]>` | — | `{ value, label, disabled? }`. |
| `onChange` | `(value: string) => void` | — | Called on selection. |
| `ariaLabel`? | `MaybeGetter<string>` | `'Options'` | Accessible name. |
| `direction`? | `MaybeGetter<"row" \| "column">` | `"column"` | Layout direction. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { RadioGroup, render, useState } from '@devansharora18/tardis-ts/scene'

const OPTIONS = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

function App() {
  const [theme, setTheme] = useState("dark")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <RadioGroup value={theme()} options={OPTIONS} onChange={setTheme} ariaLabel="Theme" />
    </main>
  )
}

render(<App />)
```

## Behaviour

Only the selected option, or the first enabled option, is in the tab order.
Arrow keys select and move focus. Clicking selects directly.

## Native vs web

Both hosts use the same roving focus. Web applies radio ARIA; native exports roles and state.

## Mistakes

Wrong: `value={theme}`. Right: `value={theme()}`.

## See also

- [Forms](../../guides/forms.md)
