---
title: resolveRuntimeEntry
description: Find the scene runtime module used by a native bundle.
group: API: compiler
order: 10
---

# resolveRuntimeEntry

Find the scene runtime module used by a native bundle.

## Signature

```ts
function resolveRuntimeEntry(): string
```

## Parameters

This function takes no parameters.

## Returns

`string`

## Example

```ts
import { resolveRuntimeEntry } from '@devansharora18/tardis-ts/compiler'

const entry = resolveRuntimeEntry()
console.log(entry)
```

## Behaviour

Honors `TARDIS_TS_SCENE_ENTRY`, then checks the installed package layout and the repository source tree. `bundleApp` uses it when `runtime` is omitted.

## See also

- [bundleApp](bundleApp.md)

Source: `src/compiler/bundle.ts`. Package: `@devansharora18/tardis-ts/compiler`.
