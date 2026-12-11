---
title: Rendering
description: Understand scene nodes, dynamic regions, and the JSX compiler.
group: Concepts
order: 3
---

# Rendering

This page explains scene nodes, dynamic regions, and how JSX compiles.

## Point

A component returns scene nodes. The runtime mounts them once. Signal reads bind values to those nodes.
The host draws the tree; the runtime does not re-run the component.

## JSX compiles to scene calls

The compiler rewrites JSX and reactive expressions.

```tsx
// fragment
<div title={name()}>Count: {count()}</div>
```

```ts
// fragment
_tjsx("div", { title: () => name() }, "Count: ", _tdynamic(() => count()))
```

Event props stay functions. `key` and `ref` stay static. Braced component props become getters.

## Node kinds

| Kind | Use |
|---|---|
| `view` | Container with flex layout. |
| `text` | Text run. `span`, `p`, `h1`, and `a` create text nodes. |
| `richText` | Runs with inline styles. |
| `image` | Image with `src` and `fit`. |
| `scroll` | Clipped scrolling view. |
| `fragment` | Transparent grouping. |

## Dynamic regions

An expression child becomes a dynamic region. A signal write re-evaluates only that region.

```tsx
// fragment
<p>{count()}</p>
```

The region reconciles its children in an effect. Each evaluation gets a new owner.
Today it destroys and rebuilds its children. Keyed reuse is not implemented.

## Closed tag set

Supported intrinsic tags: `div section main header footer nav ul li span a label strong em p h1 h2 h3 h4 h5 h6 button img canvas`.
Unknown tags throw `tardis-ts: unknown element <name>`.

## Rules

- Components run once. Put reactive branches in JSX.
- Use `key` for stable identity in static lists. It does not enable keyed reconciliation yet.
- Do not return a Promise or a raw DOM node from a component.
- Use `Fragment` or an array for groups.

## Common mistakes

Wrong: `<article>` or `<pre>`.

Right: `<section>` or a `<div>` with styles.

Wrong: `return items.map(...)` from a component that must update.

Right: return JSX with `{items().map(...)}` in a dynamic region.

## See also

- [Hosts](hosts.md)
- [Styling](styling.md)
- [Patch protocol](../reference/patch-protocol.md)
