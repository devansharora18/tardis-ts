---
title: useCallback
description: Name a stable callback inside a component.
group: API: scene
order: 10
---

# useCallback

Name a stable callback inside a component.

## Signature

```ts
function useCallback<T extends (...args: never[]) => unknown>(callback: T, _deps?: readonly unknown[]): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `callback` | `T` | — | — |
| `_deps` | `readonly unknown[] \| undefined` | — | — |

## Returns

`T`

## Example

```tsx
import { render, useCallback } from '@devansharora18/tardis-ts/scene'

function App() {
  const log = useCallback(() => console.log("clicked"), [])
  return <button onClick={log}>Log</button>
}

render(<App />)
```

## Behaviour

Components run once, so the hook returns the same function. The dependency list is accepted for React-style call sites but does not reschedule anything.

## See also

- [useState](useState.md)

Source: `src/scene/hooks.ts`. Package: `@devansharora18/tardis-ts/scene`.
