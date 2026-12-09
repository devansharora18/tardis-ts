---
title: Lists and large data
description: Render 100k rows with VirtualList and arbitrary content with ScrollView.
group: Guides
order: 2
---

# Lists and large data

This page renders 100k rows with `VirtualList` and arbitrary content with `ScrollView`.

## Goal

Keep the scene small. Mount only visible rows. Give scroll containers explicit sizes.

## Final code

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState, VirtualList } from '@devansharora18/tardis-ts/scene'

const ROWS = Array.from({ length: 100_000 }, (_, index) => ({
  id: index + 1,
  name: `Row ${index + 1}`,
}))

function App() {
  const [query, setQuery] = useState("")
  const visible = (): typeof ROWS => {
    const text = query().trim().toLowerCase()
    if (!text) return ROWS
    return ROWS.filter((row) => row.name.toLowerCase().includes(text))
  }

  return (
    <main style={{ padding: 24, gap: 12 }}>
      <h1>100,000 rows</h1>
      <input
        value={query}
        onChange={(event) => setQuery(event.text ?? "")}
        placeholder="Filter rows"
        style={{ width: 280 }}
      />
      <VirtualList
        items={visible}
        rowHeight={32}
        height={600}
        overscan={6}
        renderRow={(row) => (
          <div
            style={{
              height: 32,
              flexDirection: "row",
              alignItems: "center",
              paddingLeft: 8,
              borderBottomWidth: 1,
              borderColor: "#222222",
            }}
          >
            <span style={{ width: 64, color: "#666666" }}>{row.id}</span>
            <span>{row.name}</span>
          </div>
        )}
      />
    </main>
  )
}

render(<App />)
```

`<input>` is not a Tardis tag. Use `TextField` from the scene package. The example above is intentionally wrong so the linter catches it.

## Correct input

```tsx
import { TextField } from '@devansharora18/tardis-ts/scene'

<TextField
  value={query}
  onChange={setQuery}
  placeholder="Filter rows"
  width={280}
/>
```

## Walkthrough

`VirtualList` needs `items`, `rowHeight`, `height`, and `renderRow`.
It mounts the visible slice plus `overscan` rows.
A 100k-row list keeps a few dozen scene nodes.

For arbitrary content, use `ScrollView`. It needs `height` and `contentHeight`.

```tsx
<ScrollView height={400} contentHeight={1600}>
  <div style={{ gap: 12, padding: 16 }}>
    {items().map((item) => <p key={item}>{item}</p>)}
  </div>
</ScrollView>
```

## Variations

- Control scroll with `scrollTop` and `onScroll`.
- Set `showScrollbar={false}` to hide the thumb.
- Use a fixed-size row. Variable heights are not measured.

## Limits

- No keyed reconciliation. A changed array rebuilds visible rows.
- No variable row heights. `rowHeight` is a number.
- No horizontal scroll on native.

## See also

- [VirtualList](../reference/components/VirtualList.md)
- [ScrollView](../reference/components/ScrollView.md)
- [Limits](../limits.md)
