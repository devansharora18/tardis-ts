---
title: jsx
description: Create a scene node from a tag or component.
group: Reference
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
| `props?` | `Record<string` | — | — |
| `unknown>` | `unknown` | — | — |
| `...children` | `unknown[]` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { jsx } from '@devansharora18/tardis-ts'

// See the guide that uses jsx.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/jsx.ts`. Package: `@devansharora18/tardis-ts`.
