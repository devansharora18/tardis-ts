---
title: jsx
description: Create a scene node from a tag or component.
group: API: scene
order: 10
---

# jsx

Create a scene node from a tag or component.

## Signature

```ts
function jsx(type: string, props?: Record<string, unknown>, ...children: unknown[]): SceneNode
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `type` | `string` | — | — |
| `props` | `Record<string, unknown> \| undefined` | — | — |
| `...children` | `unknown[]` | — | — |

## Returns

`SceneNode`

## Example

```tsx
import { jsx, render } from '@devansharora18/tardis-ts/scene'

render(jsx("h1", {}, "Hello"))
```

## Behaviour

The compiler emits `jsx` calls. You normally write JSX instead. Components are functions called once.

## Mistakes

Wrong: use `jsx` with an unknown tag. Right: use a supported tag or a component.

## See also

- [Rendering](../../concepts/rendering.md)

Source: `src/scene/jsx.ts`. Package: `@devansharora18/tardis-ts/scene`.
