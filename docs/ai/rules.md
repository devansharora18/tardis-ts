# Agent rules

Each rule lists the rule, why it exists, wrong code, right code, and how to detect the mistake.

## 1. Components run once

**Rule:** Put reactive branches in JSX, not in an `if` in the component body.

**Why:** The component function is called once. A branch in the body cannot re-evaluate.

**Wrong:**
```tsx
if (open()) return <Panel />
return <Closed />
```

**Right:**
```tsx
return <div>{open() ? <Panel /> : <Closed />}</div>
```

**Detect:** The UI never changes when state changes, but the value is correct in a handler.

## 2. Read state values correctly

**Rule:** `useState` returns `[value, set]`. The value is callable and coerces. JSX unwraps it.

**Why:** The value is a getter function with coercion, not a plain number.

**Wrong:**
```tsx
setCount(count)
```

**Right:**
```tsx
setCount(count + 1)
```

**Detect:** The state becomes a function, or a text node prints a function body.

## 3. Read component props lazily

**Rule:** Braced props compile to getters. Do not destructure them at the top.

**Why:** Destructuring reads once and loses reactivity.

**Wrong:**
```tsx
function Card(props: { title: string }) {
  const title = props.title
  return <h1>{title}</h1>
}
```

**Right:**
```tsx
function Card(props: { title: string }) {
  return <h1>{props.title}</h1>
}
```

**Detect:** A prop updates in the parent but the child stays stale.

## 4. Call the getter when a component reads once

**Rule:** `Checkbox`, `Select`, `RadioGroup`, `Dialog`, `VirtualList`, and `ScrollView` read a getter once.

**Why:** Passing a state getter directly passes a function, not the value.

**Wrong:**
```tsx
<Checkbox checked={on} />
<Select value={theme} options={OPTIONS} />
<Dialog open={open} />
```

**Right:**
```tsx
<Checkbox checked={on()} />
<Select value={theme()} options={OPTIONS} />
<Dialog open={open()} />
```

**Detect:** A checkbox is always checked, a select shows no value, or a dialog is always open.

## 5. Hooks are not React hooks

**Rule:** `deps` are getters to track, not a re-render list. `useCallback` returns the callback.

**Why:** The runtime uses effects and computeds, not a component re-render.

**Wrong:**
```tsx
useEffect(fn, [count()])
```

**Right:**
```tsx
useEffect(fn, [count])
```

**Detect:** An effect never re-runs after state changes.

## 6. `onClick` and `onPress` are the same

**Rule:** Use either. Both activate the nearest clickable ancestor.

**Why:** The runtime maps both to activation.

**Detect:** Duplicate handlers if both are set.

## 7. Styles are typed objects

**Rule:** Use style objects and flexbox. `className` is web-only.

**Why:** Native maps styles to taffy and tiny-skia. It has no CSS parser.

**Wrong:**
```tsx
<div className="card" style={{ display: "grid" }} />
```

**Right:**
```tsx
<div style={{ flexDirection: "row", gap: 8, padding: 16 }} />
```

**Detect:** Native ignores classes, or layout uses unsupported properties.

## 8. Dynamic arrays rebuild

**Rule:** Do not keep focus, caret, scroll, or local state inside a dynamic list row.

**Why:** Keyed reconciliation is not implemented. A changed array destroys and rebuilds its children.

**Wrong:**
```tsx
{items().map((item) => <Row key={item.id} item={item} />)}
```

**Right:**
```tsx
const [editing, setEditing] = useState<number | null>(null)
```

**Detect:** The input loses focus after adding or removing a row.

## 9. Give scroll containers sizes

**Rule:** `ScrollView` needs `contentHeight`. `VirtualList` needs a fixed `rowHeight`.

**Why:** Layout measurement does not flow back to JS.

**Wrong:**
```tsx
<ScrollView>{content}</ScrollView>
```

**Right:**
```tsx
<ScrollView height={400} contentHeight={1200}>{content}</ScrollView>
```

**Detect:** The scrollbar is missing, the content is clipped, or rows overlap.

## 10. Mixed inline text is not a paragraph

**Rule:** `<p>Hello <strong>world</strong></p>` wraps per span.

**Why:** Mixed text becomes a row of text nodes, not one shaped paragraph.

**Wrong:**
```tsx
<p>Hello <strong>world</strong></p>
```

**Right:**
```tsx
<RichTextEditor runs={runs} onChange={...} />
```

**Detect:** A long paragraph wraps at the bold word instead of the page edge.

## 11. Native has no web layout features

**Rule:** No horizontal scroll, grid, z-index, transforms, shadows, or animations on native.

**Why:** The native core implements a flexbox subset and CPU paint.

**Wrong:**
```tsx
<div style={{ display: "grid", zIndex: 2, boxShadow: "0 2px 8px #000" }} />
```

**Right:**
```tsx
<div style={{ flexDirection: "column", borderWidth: 1 }} />
```

**Detect:** Native clips content, ignores the overlay order, or shows no shadow.

## 12. Patches are atomic

**Rule:** A bad patch keeps the last good frame. Do not depend on partial application.

**Why:** The host rejects the whole frame on a decode error.

**Detect:** A native error says `patch rejected` and the screen keeps its previous state.

## 13. `hydrate` is a remount

**Rule:** Server and client text must match. `hydrate` does a verified remount.

**Why:** It does not adopt server nodes.

**Wrong:**
```ts
hydrate(App, document.body)
```

**Right:**
```ts
hydrate(App, document.getElementById("app")!)
```

**Detect:** A hydration mismatch warning, or lost server markup.

## 14. Never invent APIs

**Rule:** Use only exports listed in `site/docs/content/reference/api/`.

**Why:** The framework is small and the public surface is closed.

**Detect:** `has no exported member`, `unknown element`, or `cannot mount value of type`.

## See also

- [AGENTS.md](../../AGENTS.md)
- [Limits](../../site/docs/content/limits.md)
- [API reference](../../site/docs/content/reference/api/useState.md)
