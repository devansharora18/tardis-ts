---
title: setViewport
description: Set the viewport size used by layout and responsive code.
group: API: scene
order: 10
---

# setViewport

Set the viewport size used by layout and responsive code.

## Signature

```ts
function setViewport(nextWidth: number, nextHeight: number): void
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `nextWidth` | `number` | — | — |
| `nextHeight` | `number` | — | — |

## Returns

`void`

## Example

```ts
import { setViewport } from '@devansharora18/tardis-ts/scene'

setViewport(1024, 768)
```

## Behaviour

Rounds the values and ignores zero or negatives. The web host also calls it from its resize listener.

## See also

- [useViewport](useViewport.md)

Source: `src/scene/viewport.ts`. Package: `@devansharora18/tardis-ts/scene`.
