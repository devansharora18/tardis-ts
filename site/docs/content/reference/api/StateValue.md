---
title: StateValue
description: A value that is also a getter, returned by `useState`.
group: API: scene
order: 10
---

# StateValue

A value that is also a getter, returned by `useState`.

## Signature

```ts
export type StateValue<T> = T & StateGetter<T>
```

## Members

This type has no members.

## Example

```tsx
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>
}

render(<App />)
```

## Behaviour

`StateValue<T>` is `T & (() => T)`. JSX children read it directly, arithmetic coerces it, and handlers can call `count()` for a fresh read. The setter accepts a value or an updater.

## Mistakes

Wrong: `setCount(count)`. Right: `setCount(count + 1)`. Passing the getter sets a function.

## See also

- [Mental model](../../concepts/mental-model.md)
- [useState](useState.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
