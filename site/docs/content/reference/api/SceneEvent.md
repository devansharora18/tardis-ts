---
title: SceneEvent
description: `SceneEvent` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# SceneEvent

`SceneEvent` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface SceneEvent
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `type` | `string` | — |
| `phase`? | `"up" \| "down" \| "move" \| undefined` | — |
| `node`? | `number \| undefined` | — |
| `x`? | `number \| undefined` | — |
| `y`? | `number \| undefined` | — |
| `localX`? | `number \| undefined` | — |
| `localY`? | `number \| undefined` | — |
| `textOffset`? | `number \| undefined` | UTF-16 caret offset when the pointer hits a rich text node. |
| `button`? | `number \| undefined` | — |
| `key`? | `string \| undefined` | — |
| `value`? | `string \| undefined` | — |
| `text`? | `string \| undefined` | — |
| `composition`? | `"start" \| "update" \| "end" \| undefined` | — |
| `composing`? | `boolean \| undefined` | — |
| `action`? | `string \| undefined` | — |
| `replace`? | `boolean \| undefined` | — |
| `preventDefault`? | `(() => void) \| undefined` | — |
| `defaultPrevented`? | `boolean \| undefined` | — |
| `dx`? | `number \| undefined` | — |
| `dy`? | `number \| undefined` | — |
| `width`? | `number \| undefined` | — |
| `height`? | `number \| undefined` | — |
| `repeat`? | `boolean \| undefined` | — |
| `mods`? | `{ ctrl: boolean; shift: boolean; alt: boolean; meta: boolean; } \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/types.ts`. Package: `@devansharora18/tardis-ts/scene`.
