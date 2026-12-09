---
title: Tabs
description: Switch panels with local state.
group: Recipes
order: 9
---

# Tabs

Switch panels with local state.

## Goal

Switch panels with local state.

## Final code

Complete files from `examples/docs/recipes/tabs/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

const TABS = ["Overview", "Activity", "Settings"]

function App() {
  const [active, setActive] = useState("Overview")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Tabs</h1>
      <div style={{ flexDirection: "row", gap: 8 }}>
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActive(tab)}>{tab}</button>
        ))}
      </div>
      <p>{active()} panel</p>
    </main>
  )
}

render(<App />)
```

[Native screenshot](./tabs.png)

## Walkthrough

The active tab is a string signal. Each button sets it. The panel reads it.

## Variations

Add keyboard arrow navigation.

## Limits

No built-in tab component. Use roles and focus states.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
