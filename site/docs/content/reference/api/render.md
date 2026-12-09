---
title: render
description: Mount a scene into the current host.
group: Reference
order: 10
---

# render

Mount a scene into the current host.

## Signature

```ts
function render(input: (() => unknown) | unknown): RenderHandle
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `input` | `(() => unknown) | unknown` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { render } from '@devansharora18/tardis-ts'

// See the guide that uses render.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/render.ts`. Package: `@devansharora18/tardis-ts`.
