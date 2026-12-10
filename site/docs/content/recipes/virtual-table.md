---
title: 100k-row virtual table
description: Render 100k rows without mounting them all.
group: Recipes
order: 6
---

# 100k-row virtual table

Render 100k rows without mounting them all.

## Goal

Render 100k rows without mounting them all.

## Final code

Complete files from `examples/docs/recipes/virtual-table/`.

`app.tsx`:

```tsx
import '@devansharora18/tardis-ts/web'
import { render, VirtualList } from '@devansharora18/tardis-ts/scene'

const ROWS = Array.from({ length: 100_000 }, (_, index) => index + 1)

function App() {
  return (
    <main style={{ padding: 24, gap: 8 }}>
      <h1>100,000 rows</h1>
      <VirtualList
        items={ROWS}
        rowHeight={30}
        height={540}
        overscan={6}
        renderRow={(row) => (
          <div style={{ height: 30, flexDirection: "row", alignItems: "center", gap: 16, paddingLeft: 8, backgroundColor: row % 2 === 0 ? "#f4f4f0" : "#ffffff" }}>
            <span style={{ width: 72, color: "#5b616e" }}>{row}</span>
            <span>Row {row}</span>
          </div>
        )}
      />
    </main>
  )
}

render(<App />)
```

[Native screenshot](./virtual-table.png)

## Walkthrough

`VirtualList` mounts the visible rows plus overscan. `rowHeight` is fixed.

## Variations

Add a filter with `TextField` and pass a filtered array getter.

## Limits

Variable row heights are not measured.

## See also

- [Examples catalog](../start/first-app.md)
- [Limits](../limits.md)
