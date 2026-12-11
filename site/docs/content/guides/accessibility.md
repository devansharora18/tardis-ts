---
title: Accessibility
description: Use semantic tags, roles, labels, focus, and ARIA on both hosts.
group: Guides
order: 6
---

# Accessibility

This page shows how to make a scene usable with a keyboard and a screen reader.

## Goal

Every control is focusable, labelled, and operable by keyboard. Web gets ARIA. Native gets AccessKit.

## Final code

```tsx
import '@devansharora18/tardis-ts/web'
import { render, TextField, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [name, setName] = useState("")
  const [saved, setSaved] = useState(false)

  return (
    <main style={{ padding: 32, gap: 12, width: 360 }}>
      <h1>Profile</h1>
      <label style={{ gap: 4 }}>
        <span>Name</span>
        <TextField
          value={name()}
          onChange={setName}
          ariaLabel="Name"
          width={320}
        />
      </label>
      <button
        role="button"
        tabIndex={0}
        aria-label="Save profile"
        onClick={() => setSaved(true)}
      >
        Save
      </button>
      {saved() ? <p role="status">Saved</p> : null}
    </main>
  )
}

render(<App />)
```

## Walkthrough

Semantic tags render as real elements on web: `button`, `h1`, `p`, `ul`, `li`, `label`, `strong`, `em`.

`role`, `tabIndex`, and `aria-*` travel in the scene. Web applies attributes. Native stores them for AccessKit.

Pointer down focuses the nearest focusable ancestor. Tab and Shift+Tab move through nodes with `tabIndex >= 0`.

`Dialog` traps Tab, closes on Escape, and restores the previous focus.

## Rules

- Use a real `button` for actions.
- Give every input an accessible name. Use `FormField` or `ariaLabel`.
- Keep a logical tab order.
- Put status text in `role="status"` or `role="alert"`.
- Do not use color alone to show state.

## Limits

- AccessKit does not expose text selection or caret ranges.
- Native screen-reader testing is still a host check.
- Focus-visible styles are not implemented.
- There is no axe or browser-matrix CI yet.

## See also

- [Events and focus](../concepts/events-focus.md)
- [Dialog](../reference/components/Dialog.md)
- [Testing apps](testing-apps.md)
