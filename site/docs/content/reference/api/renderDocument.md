---
title: renderDocument
description: Wrap a server fragment in a document with the required base styles.
group: Reference
order: 10
---

# renderDocument

Wrap a server fragment in a document with the required base styles.

## Signature

```ts
function renderDocument(bodyHtml: string, options?: DocumentOptions): string
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `bodyHtml` | `string` | — | — |
| `options?` | `DocumentOptions` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { renderDocument } from '@devansharora18/tardis-ts/ssr'

// See the guide that uses renderDocument.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/ssr/render.ts`. Package: `@devansharora18/tardis-ts/ssr`.
