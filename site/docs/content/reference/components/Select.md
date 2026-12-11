---
title: Select
description: Choose one option from a combobox and listbox.
group: Components
order: 23
---

# Select

This page chooses one option from a combobox and listbox.

## Signature

```ts
Select(props: SelectProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `value` | `MaybeGetter<string>` | `''` | Selected value. |
| `options` | `MaybeGetter<SelectOption[]>` | — | `{ value, label, disabled? }`. |
| `onChange` | `(value: string) => void` | — | Called on selection. |
| `placeholder`? | `MaybeGetter<string>` | `'Select…'` | Empty state. |
| `ariaLabel`? | `MaybeGetter<string>` | `'Select'` | Accessible name. |
| `width`? | `MaybeGetter<number>` | `200` | Trigger width. |
| `disabled`? | `MaybeGetter<boolean>` | `false` | Block interaction. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, Select, useState } from '@devansharora18/tardis-ts/scene'

const OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
]

function App() {
  const [filter, setFilter] = useState("all")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <Select value={filter()} options={OPTIONS} onChange={setFilter} ariaLabel="Filter" />
      <p>{filter()}</p>
    </main>
  )
}

render(<App />)
```

## Behaviour

The trigger is a combobox. The list is a listbox in normal flow, not a floating overlay.
Arrow keys move the active option. Enter selects. Escape closes.

## Native vs web

Both hosts use the same custom control. Web applies combobox/listbox ARIA; native exports roles and values.

## Mistakes

Both `value={filter}` and `value={filter()}` work; the component unwraps a getter.
Prefer `value={filter}` so the selection follows the signal.

## See also

- [Forms](../../guides/forms.md)
