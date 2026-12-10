---
title: Settings page
description: Combine checkbox, select, and radio controls.
group: Recipes
order: 10
---

# Settings page

Combine checkbox, select, and radio controls.

## Goal

Combine checkbox, select, and radio controls.

## Final code

Complete files from `examples/docs/recipes/settings/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { Checkbox, RadioGroup, render, Select, useState } from '@devansharora18/tardis-ts/scene'

const THEMES = [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]
const DENSITY = [{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]

function App() {
  const [notifications, setNotifications] = useState(true)
  const [theme, setTheme] = useState("dark")
  const [density, setDensity] = useState("comfortable")
  return (
    <main style={{ padding: 32, gap: 16, width: 420 }}>
      <h1>Settings</h1>
      <Checkbox checked={notifications()} onChange={setNotifications} label="Notifications" />
      <Select value={theme()} options={THEMES} onChange={setTheme} ariaLabel="Theme" />
      <RadioGroup value={density()} options={DENSITY} onChange={setDensity} ariaLabel="Density" direction="row" />
      <p>{theme()} · {density()}</p>
    </main>
  )
}

render(<App />)
```

[Native screenshot](./settings.png)

## Walkthrough

Each control reads a signal value and writes it back. The summary reads all three.

## Variations

Persist settings in localStorage.

## Limits

Checkbox, Select, and RadioGroup accept a value or a getter. Pass the getter to track changes.

## See also

- [Examples catalog](../start/first-app.md)
- [Limits](../limits.md)
