---
title: createOwner
description: Create a bare owner record for cleanup tracking.
group: API: scene
order: 10
---

# createOwner

Create a bare owner record for cleanup tracking.

## Signature

```ts
function createOwner(): Owner
```

## Parameters

This function takes no parameters.

## Returns

`Owner`

## Example

```ts
import { createOwner, disposeOwner } from '@devansharora18/tardis-ts/scene'

const owner = createOwner()
disposeOwner(owner)
console.log(owner.disposed)
```

## Behaviour

Owners hold a list of cleanups and a disposed flag. `createRoot` creates one and runs the callback inside it; use this pair only when a host or test needs a manual scope.

## See also

- [createRoot](createRoot.md)
- [disposeOwner](disposeOwner.md)

Source: `src/scene/signals.ts`. Package: `@devansharora18/tardis-ts/scene`.
