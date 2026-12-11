---
title: Mental model
description: Learn the twelve rules that make Tardis TS different from React.
group: Concepts
order: 1
---

# Mental model

This page teaches the twelve rules you need before writing Tardis TS code.

## Point

A Tardis TS app builds a retained scene tree once. Signals update the nodes that read them.
The host applies a patch. Nothing re-runs your component to find changes.

## The flow

```text
component runs once -> scene nodes
signal write -> bound nodes update -> patch
patch -> native core, DOM host, or StringHost
```

## 1. Components run once

Reactive branches belong in JSX. An `if` in the component body runs once.

```tsx
// fragment
// Wrong: runs once
if (open()) return <Panel />
return <Closed />
```

```tsx
// fragment
// Right: updates
return <div>{open() ? <Panel /> : <Closed />}</div>
```

## 2. `useState` returns a callable value

`count()` reads. `count + 1` coerces. JSX unwraps `{count}`.
Call it in effects, handlers, and non-JSX expressions.

```tsx
// fragment
const [count, setCount] = useState(0)

// Right in JSX
<p>Count: {count}</p>

// Right in a handler
onClick={() => setCount(count + 1)}

// Wrong in a handler: passes the getter object
onClick={() => setCount(count)}
```

## 3. Braced component props become getters

A braced prop is passed as `() => value`. Read it lazily.
Do not destructure it at the top of a component if it must update.

```tsx
// fragment
// Wrong: reads once
function Card(props: { title: string }) {
  const title = props.title
  return <h1>{title}</h1>
}
```

```tsx
// fragment
// Right: reads lazily
function Card(props: { title: string }) {
  return <h1>{props.title}</h1>
}
```

A prop typed `MaybeGetter<T>` is read by the component. A braced prop is already a
getter, so call the state value: `checked={on()}`. Passing `checked={on}` hands over
the function, and a function is always truthy.

## 4. Hooks share names, not React semantics

`useState` returns a signal-backed value. `useMemo` computes once and tracks reads.
`useEffect` runs once and re-runs when a getter in `deps` changes.
`useCallback` returns the callback. Dependency arrays are read-tracking lists, not a re-render scheduler.

```tsx
// fragment
useEffect(() => {
  console.log(count())
}, [count])
```

Pass the getter, not `count()`; a value in `deps` is read once.

## 5. `onClick` and `onPress` are the same

Use either name. Both fire on activation.

## 6. Styles are objects; flexbox only

`style={{ padding: 16, gap: 8 }}`. No CSS files on native. `className` is web-only.
There is no grid, z-index, transform, shadow, or animation.

`Style` is `Record<string, unknown>`, so TypeScript does not check the keys.
A key the host does not map is ignored, so check the style reference before using one.

## 7. Dynamic arrays rebuild their children

There is no keyed reconciliation yet. Do not keep caret, focus, scroll, or local state inside list items.
Lift it into signals outside the list.

```tsx
// fragment
// Wrong: the field remounts on every add
{items().map((item) => <Row key={item.id} item={item} />)}
```

```tsx
// fragment
// Right: keep editable state outside the list
const [draft, setDraft] = useState("")
```

## 8. `ScrollView` and `VirtualList` need sizes

`ScrollView` needs `contentHeight`. `VirtualList` needs a fixed `rowHeight`.

## 9. Mixed inline text wraps per span

`<p>Hello <strong>world</strong></p>` becomes a row of text nodes.
It wraps at the span edge, not as one paragraph.

## 10. Native lacks web layout features

No horizontal scroll. No grid, z-index, transforms, animations, or hover styles.
Use `VirtualList` for wide data. Keep interactive controls inside the viewport.

## 11. Patches are atomic

A bad frame is dropped. The last good frame stays on screen.
Node ids are never reused.

## 12. `hydrate` is a verified remount

It renders into a staging host, compares text, then moves the live tree in.
It is not server-node adoption. There is no streaming.

## Common mistakes

- Writing an `if` for a reactive branch.
- Destructuring a prop that must update.
- Treating `deps` as a re-render list.
- Putting an input inside a dynamic list and expecting focus to survive.

## See also

- [Reactivity](reactivity.md)
- [Rendering](rendering.md)
- [Coming from React](../guides/coming-from-react.md)
