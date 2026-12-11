---
title: renderDocument
description: Wrap a server fragment in a document with the required base styles.
group: API: ssr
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
| `options`? | `DocumentOptions` | `{}` | — |

## Returns

`string`

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/ssr/render.ts`. Package: `@devansharora18/tardis-ts/ssr`.
