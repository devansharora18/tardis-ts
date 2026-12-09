---
title: createResource
description: Fetch async data with loading, error, refetch, abort, and last-request-wins.
group: Reference
order: 10
---

# createResource

Fetch async data with loading, error, refetch, abort, and last-request-wins.

## Signature

```ts
function createResource<T>(fetcher: (signal?: AbortSignal) => Promise<T>, options?: { initial?: T; }): Resource<T>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `fetcher` | `(signal?: AbortSignal) => Promise<T>` | — | — |
| `options?` | `{ initial?: T; }` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createResource } from '@devansharora18/tardis-ts'

// See the guide that uses createResource.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/resource.ts`. Package: `@devansharora18/tardis-ts`.
