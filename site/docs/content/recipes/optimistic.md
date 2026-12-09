---
title: Optimistic mutation
description: Show a pending item before the mutation resolves.
group: Recipes
order: 12
---

# Optimistic mutation

Show a pending item before the mutation resolves.

## Goal

Show a pending item before the mutation resolves.

## Final code

Complete files from `examples/docs/recipes/optimistic/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { createMutation, render, useState } from '@devansharora18/tardis-ts/scene'

type Item = { id: number; text: string }

function App() {
  const [items, setItems] = useState<Item[]>([{ id: 1, text: "Alpha" }])
  const nextId = 2
  const save = createMutation(async (text: string) => text, {
    onSuccess: (text) => {
      setItems(items().map((item) => item.text === "Saving..." ? { id: item.id, text } : item))
    },
  })

  const add = (): void => {
    setItems([...items(), { id: nextId, text: "Saving..." }])
    void save.mutate("Gamma")
  }

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Optimistic</h1>
      <button onClick={add}>Add Gamma</button>
      {items().map((item) => <p key={item.id}>{item.text}</p>)}
    </main>
  )
}

render(<App />)
```

[Native screenshot](./optimistic.png)

## Walkthrough

The list gets a `Saving...` row immediately. `onSuccess` replaces it with the result.

## Variations

Add error rollback in `onError`.

## Limits

Dynamic arrays rebuild. Keys do not preserve row state.

## See also

- [Examples catalog](../../../start/first-app.md)
- [Limits](../../limits.md)
