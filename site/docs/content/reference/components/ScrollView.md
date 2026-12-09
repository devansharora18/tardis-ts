---
title: ScrollView
description: Clip and scroll arbitrary content with an explicit content height.
group: Components
order: 26
---

# ScrollView

This page clips and scrolls arbitrary content with an explicit content height.

## Signature

```ts
ScrollView(props: ScrollViewProps): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `height` | `MaybeGetter<number>` | `200` | Viewport height. |
| `contentHeight` | `MaybeGetter<number>` | `height` | Total content height. |
| `scrollTop` | `MaybeGetter<number>` | — | Controlled offset. |
| `onScroll` | `(value: number) => void` | — | Scroll callback. |
| `showScrollbar` | `MaybeGetter<boolean>` | `true` | Show the draggable thumb. |
| `children` | `unknown` or `unknown[]` | — | Content. |

## Example

```tsx
import '@devansharora18/tardis-ts/web'
import { render, ScrollView } from '@devansharora18/tardis-ts/scene'

const paragraphs = Array.from({ length: 40 }, (_, index) => `Paragraph ${index + 1}`)

function App() {
  return (
    <main style={{ padding: 32 }}>
      <ScrollView height={320} contentHeight={40 * 40}>
        <div style={{ gap: 12, padding: 16 }}>
          {paragraphs.map((text) => <p key={text}>{text}</p>)}
        </div>
      </ScrollView>
    </main>
  )
}

render(<App />)
```

## Behaviour

The viewport clips its children. Wheel scrolling moves the inner view. The scrollbar thumb is draggable.
`contentHeight` is explicit because layout measurement does not flow back to JS.

## Native vs web

Both hosts clip and offset the inner view. Web uses DOM clipping; native clips in tiny-skia.
There is no horizontal scrolling.

## Mistakes

Wrong: omit `contentHeight` and expect auto-sizing. Right: pass the real content height.

Wrong: nest a `ScrollView` inside a list row that rebuilds. Right: keep scroll state outside the row.

## See also

- [Lists and large data](../../guides/lists-large-data.md)
- [Limits](../../limits.md)
