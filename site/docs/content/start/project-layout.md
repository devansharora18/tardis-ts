---
title: Project layout
description: Use the app, pages, components, and lib layout that the scaffolder and examples share.
group: Start
order: 3
---

# Project layout

This page shows the app, pages, components, and lib layout that the scaffolder and examples share.

## Tree

```text
my-app/
  app.tsx
  pages/
    home/main.tsx
  components/
    Counter.tsx
  lib/
  package.json
  tsconfig.json
  README.md
```

`app.tsx` is the entry. It imports the web host, imports a page, and calls `render`.

`pages/<name>/main.tsx` is a screen. It composes components and holds layout.

`components/` holds one component per file. Name the file after the component.

`lib/` holds pure logic: state, validation, parsing, formatting. No JSX.

## Example

```tsx
// fragment
import '@devansharora18/tardis-ts/web'
import { render } from '@devansharora18/tardis-ts/scene'
import { HomePage } from './pages/home/main'

render(<HomePage />)
```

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

```tsx
import { useState } from '@devansharora18/tardis-ts/scene'

export function Counter() {
  const [count, setCount] = useState(0)
  return (
    <div style={{ gap: 12 }}>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  )
}
```

## Rules

- Keep one render entry. The CLI resolves `app.tsx`, `src/app.tsx`, `index.tsx`, or `src/index.tsx`.
- Use relative imports for local files.
- Use `@devansharora18/tardis-ts/scene` for runtime imports.
- Use `@devansharora18/tardis-ts/web` once, in the entry.
- Put state in `lib/` when more than one component needs it.

## Common mistakes

Wrong: a route file imports the web host.

Right: only `app.tsx` imports the web host.

Wrong: a component file also calls `render`.

Right: one `render` call in the entry.

## See also

- [First app](first-app.md)
- [Router](../guides/routing.md)
