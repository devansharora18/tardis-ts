---
title: untrack
description: Run a function without recording signal reads.
group: API: scene
order: 10
---

# untrack

Run a function without recording signal reads.

## Signature

```ts
function untrack<T>(fn: () => T): T
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fn` | `() => T` | — | — |

## Returns

`T`

## Example

```ts
import { createSignal, createEffect, untrack } from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)
createEffect(() => {
  console.log("tracked", count())
  console.log("untracked", untrack(() => count()))
})
setCount(1)
```

## Behaviour

Reads inside `untrack` do not subscribe the surrounding effect. Use it for work that should not re-run on every dependency change.

## See also

- [createEffect](createEffect.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
