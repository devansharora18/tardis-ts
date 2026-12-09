---
title: First app
description: Build a counter, run it natively and on web, then change it.
group: Start
order: 2
---

# First app

This page builds a counter, runs it in a native window and a browser, then changes it.

## Final code

Save this as `app.tsx` in a new project.

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Counter</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </main>
  )
}

render(<App />)
```

Run it natively:

```sh
npx tardis-ts dev app.tsx
```

Run it in the browser:

```sh
npx tardis-ts dev app.tsx --target web
```

## Walkthrough

`@devansharora18/tardis-ts/web` boots the DOM host in a browser. In QuickJS it is a no-op.

`render(<App />)` mounts the scene once. `App` runs once.

`useState(0)` returns `[count, setCount]`. `count` is callable and coerces to a number.
JSX unwraps it, so `{count}` renders the value.

The click handler calls `setCount(count + 1)`. The write updates the bound text node.
It does not re-run `App`.

## Add a second screen

Move the screen into `pages/home/main.tsx` and keep `app.tsx` as the entry.

```tsx
// fragment
import { Counter } from '../../components/Counter'

export function HomePage() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Counter</h1>
      <Counter />
    </main>
  )
}
```

The entry becomes:

```tsx
// fragment
import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'
import { HomePage } from './pages/home/main'

render(<HomePage />)
```

## Variations

- Use `useMemo` for a derived value.
- Use `createSignal` when state lives outside a component.
- Use `VirtualList` when the list is large.

## Limits

- Components run once. Put reactive branches in JSX.
- Dynamic arrays rebuild their children. Keyed reconciliation is not implemented.
- `TextField` has no pointer caret. Use `RichTextEditor` for click-to-caret rich text.

## See also

- [Project layout](project-layout.md)
- [Mental model](../concepts/mental-model.md)
- [Reactivity](../concepts/reactivity.md)
