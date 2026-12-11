---
title: HostOp
description: `HostOp` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# HostOp

`HostOp` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
export type HostOp =
  | {
      op: 'create'
      id: number
      kind: NodeKind
      tag: string
      parent: number
      index: number
    }
  | {
      op: 'a11y'
      id: number
      props: Record<string, string | number | boolean | null>
    }
  | { op: 'focus'; id: number | null }
  | { op: 'destroy'; id: number }
  | { op: 'insert'; id: number; parent: number; index: number }
  | { op: 'style'; id: number; props: Record<string, unknown> }
  | { op: 'text'; id: number; value: string }
  | { op: 'runs'; id: number; runs: RichRun[] }
  | {
      op: 'selection'
      id: number
      anchor: number
      caret: number
      focused: boolean
      selectionColor?: string
      caretColor?: string
    }
  | { op: 'image'; id: number; src: string; fit: string }
  | { op: 'scroll'; id: number; x: number; y: number }
```

## Members

This type has no members.

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/types.ts`. Package: `@devansharora18/tardis-ts/scene`.
