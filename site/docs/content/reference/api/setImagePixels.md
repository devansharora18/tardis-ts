---
title: setImagePixels
description: Replace an image node with raw RGBA pixels.
group: API: scene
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
| `pixels` | `Uint8Array<ArrayBufferLike>` | — | — |

## Returns

`boolean`

## Example

```ts
import { jsx, setImagePixels } from '@devansharora18/tardis-ts/scene'

const node = jsx('img', { style: { width: 4, height: 4 } })
const pixels = new Uint8Array(4 * 4 * 4).fill(255)
const applied = setImagePixels(node, 4, 4, pixels)
console.log(applied)
```

## Behaviour

Returns `false` when no native host installed `__tardis_ts_image`, which is the case on web. Pixels are RGBA, row-major, 4 bytes each. See the [images guide](../../guides/images.md).

## See also

- [Images and canvas](../../guides/images.md)

Source: `src/scene/image.ts`. Package: `@devansharora18/tardis-ts/scene`.
