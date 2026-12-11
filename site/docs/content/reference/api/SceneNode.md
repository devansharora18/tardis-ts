---
title: SceneNode
description: `SceneNode` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# SceneNode

`SceneNode` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface SceneNode
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `id` | `number` | — |
| `kind` | `NodeKind` | — |
| `tag` | `string` | — |
| `a11y` | `Record<string, string \| number \| boolean>` | — |
| `parent` | `SceneNode \| null` | — |
| `children` | `SceneNode[]` | — |
| `style` | `Record<string, unknown>` | — |
| `text` | `string` | — |
| `runs` | `RichRun[]` | — |
| `selection` | `RichSelection \| null` | — |
| `src` | `string` | — |
| `fit` | `string \| null` | — |
| `key` | `string \| number \| null` | — |
| `handlers` | `Partial<Record<string, EventHandler>>` | — |
| `attached` | `boolean` | — |
| `pending` | `DynamicValue \| null` | — |
| `dispose` | `(() => void) \| null` | — |
| `contentDispose` | `(() => void) \| null` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/types.ts`. Package: `@devansharora18/tardis-ts/scene`.
