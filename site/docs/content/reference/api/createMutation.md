---
title: createMutation
description: Run an async mutation with loading, error, latest-call-wins, and abort.
group: Reference
order: 10
---

# createMutation

Run an async mutation with loading, error, latest-call-wins, and abort.

## Signature

```ts
function createMutation<TInput, TOutput>(run: (input: TInput, signal?: AbortSignal) => Promise<TOutput>, options?: MutationOptions<TInput, TOutput>): Mutation<TInput, TOutput>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `run` | `(input: TInput` | — | — |
| `signal?` | `AbortSignal) => Promise<TOutput>` | — | — |
| `options?` | `MutationOptions<TInput` | — | — |
| `TOutput>` | `unknown` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createMutation } from '@devansharora18/tardis-ts'

// See the guide that uses createMutation.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/mutation.ts`. Package: `@devansharora18/tardis-ts`.
