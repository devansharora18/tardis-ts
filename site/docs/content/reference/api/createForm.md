---
title: createForm
description: Manage form values, validation, touched state, submit state, and reset.
group: Reference
order: 10
---

# createForm

Manage form values, validation, touched state, submit state, and reset.

## Signature

```ts
function createForm<T extends Record<string, unknown>>(options: FormOptions<T>): Form<T>
```

## Parameters

| Name | Type | Default | Meaning |
|---|---|---|---|
| `options` | `FormOptions<T>` | — | — |

## Returns

The return type is shown in the signature.

## Example

```ts
// fragment
import { createForm } from '@devansharora18/tardis-ts'

// See the guide that uses createForm.
```

## Behaviour

The symbol follows the behaviour in its source and tests.

## Mistakes

None specific beyond the rules in the mental model.

## See also

- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/form.ts`. Package: `@devansharora18/tardis-ts`.
