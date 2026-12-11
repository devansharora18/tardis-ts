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

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/image.ts`. Package: `@devansharora18/tardis-ts/scene`.
