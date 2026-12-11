---
title: RouterProps
description: `RouterProps` is exported from `@devansharora18/tardis-ts/scene`.
group: API: scene
order: 10
---

# RouterProps

`RouterProps` is exported from `@devansharora18/tardis-ts/scene`.

## Signature

```ts
interface RouterProps
```

## Members

| Member | Type | Meaning |
|---|---|---|
| `router` | `MaybeGetter<Router>` | — |
| `routes` | `MaybeGetter<RouteTable>` | — |
| `fallback`? | `(() => SceneNode \| null) \| undefined` | — |
| `guards`? | `MaybeGetter<Record<string, RouteGuard>> \| undefined` | Guards keyed by route pattern. |
| `lazy`? | `MaybeGetter<Record<string, () => Promise<RouteRenderer \| { default: RouteRenderer; }>>> \| undefined` | Loaders keyed by route pattern; resolved once and cached. |
| `loading`? | `(() => SceneNode \| null) \| undefined` | — |
| `error`? | `((error: Error) => SceneNode \| null) \| undefined` | — |

## See also

- [API index](index.md)
- [Mental model](../../concepts/mental-model.md)

Source: `src/scene/router.ts`. Package: `@devansharora18/tardis-ts/scene`.
