---
title: setImagePixels
description: Replace an image node with raw RGBA pixels.
group: Reference
order: 10
---

# setImagePixels

Replace an image node with raw RGBA pixels.

## Signature

```ts
function setImagePixels(node: SceneNode, width: number, height: number, pixels: Uint8Array): boolean
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `node` | `SceneNode` | — | — |
| `width` | `number` | — | — |
| `height` | `number` | — | — |
| `pixels` | `Uint8Array` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { setImagePixels } from '@devansharora18/tardis-ts'

// See the guide that uses setImagePixels.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/image.ts`. Package: `@devansharora18/tardis-ts`.
