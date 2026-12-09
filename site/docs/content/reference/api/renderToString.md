---
title: renderToString
description: Render a scene to an HTML string without a DOM.
group: Reference
order: 10
---

# renderToString

Render a scene to an HTML string without a DOM.

## Signature

```ts
function renderToString(factory: Factory): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `factory` | `Factory` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { renderToString } from '@devansharora18/tardis-ts/ssr'

// See the guide that uses renderToString.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/ssr/render.ts`. Package: `@devansharora18/tardis-ts/ssr`.
