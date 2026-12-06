# 0006 — React-style hooks on the signal runtime

Status: accepted, 2026-12-07.

## Context

Components run once and bind signal reads into the retained scene tree. The
runtime was fast, but app source read like a compiled output: every example is
committed as `jsx(...)` / `dynamic(...)` calls, and state reads are explicit
`count()`. The user asked for simpler, more React-shaped TSX.

## Decision

- Add `useState`, `useMemo`, `useEffect`, `useCallback` and `useRef` on top of
  the existing signal graph. They are exported from `scene` (and the package
  root).
- `useState` returns a callable getter that also coerces with `valueOf` /
  `Symbol.toPrimitive`. `{count}`, `count + 1` and `setCount(count + 1)` work;
  `count()` and `count.get()` remain available.
- JSX host bindings unwrap getter functions at binding time, including getters
  returned by getters. `render(<App />)` and `render(() => <App />)` both work.
- The compiler keeps JSX-valued props static instead of wrapping them in a
  getter. This lets `<Shell header={<Title />}>` work without the shell calling
  a hidden function.
- Components still run once. Reactive branches must be in JSX; a function-body
  `if` is evaluated once. Derived values that must update use `useMemo`/JSX.
- Keep `createSignal` and the rest of the low-level API for explicit control.

## Consequences

- New apps and the starter use ordinary React-shaped TSX with hooks.
- No virtual DOM or re-render loop was added; updates stay fine-grained.
- Existing examples remain raw `jsx()` calls until migrated. The compiler and
  runtime accept both forms.
- Hooks are not order-sensitive because there is no hook re-render pass; they
  simply create signals, memos and effects in the component body.
