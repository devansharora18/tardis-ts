---
title: Counter
description: Build the smallest stateful app.
group: Recipes
order: 1
---

# Counter

Build the smallest stateful app.

## Goal

Build the smallest stateful app.

## Final code

Complete files from `examples/docs/recipes/counter/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Counter</h1>
      <p>Count: {count}</p>
      <button style={{ width: 160 }} onClick={() => setCount(count + 1)}>Increment</button>
    </main>
  )
}

render(<App />)
```

[Native screenshot](./counter.png)

## Walkthrough

Run the app. Click Increment. The count text changes, and the component does not re-run.

## Variations

Swap `useState` for `createSignal` to move state outside the component.

## Limits

The value is callable. Use `{count}` in JSX and `count + 1` in handlers.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
