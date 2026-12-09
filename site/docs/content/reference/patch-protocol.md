---
title: Patch protocol
description: Every op, field, id rule, atomicity rule, and event payload.
group: Reference
order: 4
---

# Patch protocol

This page lists every op, field, id rule, atomicity rule, and event payload.

The runtime emits JSON patches. Native, web, and server hosts consume the same shape.

## Patch

```ts
// fragment
interface Patch {
  v: 0
  frame: number
  ops: HostOp[]
}
```

`frame` increments per flush. A host reports the applied frame back.

## Ops

| Op | Fields | Meaning |
|---|---|---|
| `create` | `id, kind, tag, parent, index` | Insert a node. |
| `destroy` | `id` | Remove a node and its subtree. |
| `style` | `id, props` | Merge style properties. |
| `text` | `id, value` | Replace a text node string. |
| `a11y` | `id, props` | Merge role, tabIndex, aria, className, href, id, target, rel, draggable. |
| `focus` | `id` | Move scene focus. `null` clears it. |
| `runs` | `id, runs` | Replace rich text runs. |
| `selection` | `id, anchor, caret, focused, selectionColor?, caretColor?` | Set rich text selection. |
| `image` | `id, src, fit` | Set image source and fit. |
| `insert` | `id, parent, index` | Reparent or reorder. |
| `scroll` | `id, x, y` | Set scroll offsets. |
| `clip` | `id, radius` | Set clip radius. |

## Id rules

- The root id is `0`.
- Ids are monotonically increasing `u32` values.
- Ids are never reused.
- A `create` precedes every op on an id. `destroy` ends it.
- A node has one parent. Use `insert` to reparent.

## Atomicity

A patch applies whole or not at all. On decode error the host keeps the last good tree.
Unknown style keys are ignored with a warning in development.

## Backpressure

JS keeps at most one patch in flight. The host sends a `frame` event when it is ready for the next.

## Events

```json
{"type":"pointer","phase":"down","x":12.5,"y":40,"button":0}
{"type":"wheel","dx":0,"dy":-120}
{"type":"key","phase":"down","code":"KeyA","repeat":false,"mods":{"ctrl":false,"shift":false,"alt":false,"meta":false}}
{"type":"text","value":"a","composition":"update"}
{"type":"resize","width":1200,"height":800,"scale":1.5}
{"type":"scroll","id":3,"x":0,"y":120}
{"type":"focus","id":5,"focused":true}
{"type":"frame","id":42,"cpu":1.8,"gpu":2.1}
{"type":"close"}
```

`SceneEvent` also carries `node`, `localX`, `localY`, `textOffset`, `key`, `action`, `composing`, `preventDefault`, and `defaultPrevented`.

Pointer hit testing is native. JS receives coordinates and scene ids, not raw platform events.

## Binary v1

v1 is planned: a `BSLT` header, op codes, string lengths, and typed style values.
The op set stays the same. The encoding changes.

## See also

- [Hosts](../concepts/hosts.md)
- [hosts.md source](https://github.com/devansharora18/tardis-ts/blob/main/docs/native/protocol.md)
- [Errors](errors.md)
