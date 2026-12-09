---
title: Coming from React
description: Translate React habits into Tardis TS rules and code.
group: Guides
order: 10
---

# Coming from React

This page translates React habits into Tardis TS rules and code.

## Point

Tardis TS looks like React and is not React. Components run once. Signals patch nodes.

## Translation table

| React habit | Tardis TS |
|---|---|
| `const [x, setX] = useState(0)` | Same. `x` is callable and coerces. |
| `{x}` in JSX | Same. JSX unwraps the getter. |
| `setX(x + 1)` | Same. The setter accepts a value or updater. |
| `useMemo(fn, [x])` | Same call. `deps` are getters. |
| `useEffect(fn, [x])` | Same call. `deps` are getters. |
| `useCallback(fn, [x])` | Same call. It returns `fn`; deps do not re-create it. |
| `useRef(0)` | Same shape: `{ current }`. |
| `createContext` / `useContext` | Use a module-level signal and import it. |
| `useReducer` | Use signals and functions in `lib/`. |
| Conditional render with `if` | Use a JSX ternary; the body runs once. |
| `items.map(...)` in JSX | Same. `key` is kept, but arrays rebuild. |
| `key` preserves item state | It does not. Keyed reconciliation is missing. |
| `className` and CSS files | Use style objects. `className` is web-only. |
| `onChange={e => setX(e.target.value)}` | `TextField` calls `onChange(value)`. |
| Controlled inputs | Same idea. `value` plus `onChange`. |
| Form libraries | `createForm` with `validate` and `onSubmit`. |
| `fetch` in `useEffect` | `createResource` with abort and last-request-wins. |
| Portals | Not supported. Use `Dialog`. |
| `Suspense` | Not supported. Use loading state from `createResource`. |
| `hydrateRoot` | `hydrate` does a verified remount. |

## Compiled patterns

State:

```tsx
// fragment
import { useState } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = useState(0)
setCount(count + 1)
```

Conditional render:

```tsx
// fragment
return <div>{open() ? <Panel /> : <Closed />}</div>
```

List:

```tsx
// fragment
return <ul>{items().map((item) => <li key={item.id}>{item.name}</li>)}</ul>
```

Form:

```tsx
// fragment
const form = createForm({ initial: { name: '' }, onSubmit: async (values) => console.log(values) })
```

## Rules that catch React habits

- Do not expect the component body to re-run.
- Do not destructure a prop that must update.
- Do not rely on keys for state preservation.
- Do not use `document` or `window` in native code.
- Do not use CSS grid, z-index, transforms, or shadows.

## See also

- [Mental model](../concepts/mental-model.md)
- [Reactivity](../concepts/reactivity.md)
- [Coming from Solid](coming-from-solid.md)
