---
title: hydrate
description: function exported from `@devansharora18/tardis-ts/ssr`.
group: Reference
order: 10
---

# hydrate

function exported from `@devansharora18/tardis-ts/ssr`.

## Signature

```ts
function hydrate(factory: () => unknown, container: Element, options?: HydrateOptions): HydratedApp
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `factory` | `() => unknown` | — | — |
| `container` | `Element` | — | — |
| `options?` | `HydrateOptions` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { hydrate } from '@devansharora18/tardis-ts/ssr'

// See the guide that uses hydrate.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/ssr/hydrate.ts`. Package: `@devansharora18/tardis-ts/ssr`.
