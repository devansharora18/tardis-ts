---
title: VirtualList
description: Mount only the visible window of a large list.
group: Components
order: 25
---

# VirtualList

This page mounts only the visible window of a large list.

## Signature

```ts
VirtualList<T>(props: VirtualListProps<T>): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `items` | `MaybeGetter<T[]>` | — | Data. |
| `rowHeight` | `MaybeGetter<number>` | `32` | Fixed row height. |
| `height` | `MaybeGetter<number>` | `400` | Viewport height. |
| `renderRow` | `(item: T, index: number) => SceneNode` | — | Row renderer. |
| `overscan`? | `MaybeGetter<number>` | `2` | Extra rows above and below. |
| `scrollTop`? | `MaybeGetter<number>` | `0` | Controlled offset. |
| `onScroll`? | `((value: number) => void)` | — | Scroll callback. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, VirtualList } from '@devansharora18/tardis-ts/scene'

const rows = Array.from({ length: 100_000 }, (_, index) => index + 1)

function App() {
  return (
    <main style={{ padding: 24, gap: 12 }}>
      <VirtualList
        items={rows}
        rowHeight={32}
        height={600}
        overscan={6}
        renderRow={(row) => (
          <div style={{ height: 32, alignItems: "center", paddingLeft: 8 }}>
            Row {row}
          </div>
        )}
      />
    </main>
  )
}

render(<App />)
```

## Behaviour

Only the visible slice plus overscan mounts. Wheel scrolling moves the window.
`items` can be a value or a getter. A getter is read on each update.

## Native vs web

Both hosts use the same scene implementation. Native clips with tiny-skia; web clips with CSS and page scroll is not used.

## Mistakes

Wrong: `rowHeight={row.height}` with different heights. Right: use a fixed height.

Wrong: `items={visible}` when `visible` is a function. Right: `items={visible()}`;
the component expects the array, not the function.

## See also

- [Lists and large data](../../guides/lists-large-data.md)
