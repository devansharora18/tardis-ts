# Tardis Compiler — React TSX to a native binary

The compiler is the Track 3C answer to the product thesis: **write React, run
native, no JavaScript engine**.

It parses a TSX subset, lowers it to a native element/state model, emits Rust,
and builds that Rust against `tardis-runtime` (Blitz + Vello CPU). There is no
Node, V8 or QuickJS in the produced process.

## Current slice

```
compiler/
  src/parse.rs       oxc TSX → AppModel
  src/model.rs       states, elements, expressions, handlers
  src/codegen.rs     AppModel → Rust source + Cargo project
  fixtures/          counter, input, typing, 1k list
native/crates/
  tardis-runtime/    Element tree, typed signals, patcher, winit window
  blitz-spike/       shared Blitz/Vello renderer and native document
```

The runtime is deliberately small:

- `Context::use_state` stores typed `Signal<T>` values by hook index;
  `use_state_keyed` and `use_effect_keyed` keep per-row signals and effects in a
  keyed store and prune unseen keys after each render.
- Effect cleanups are queued and run before pending effects, including when a
  keyed row or conditional branch disappears.
- Conditional children are built lazily, so hidden branches allocate no state.
- `Element` is a retained tree of tags, attributes, text and event closures.
- `patch_tree` updates text/attributes/handlers in place; unchanged static
  subtrees are skipped.
- The window handles focus, keyboard, IME, clicks, scrolling and softbuffer
  presentation.

## Verified today

- Counter: click changes `Counter 0` to `Counter 1`.
- Keyed rows: each stateful row in a `.map` keeps its own `useState` and runs
  its own `useEffect`; state survives sibling and parent updates and is dropped
  when the row is removed.
- Keyed reorders: rows with an explicit `key` move their DOM nodes when the
  order changes, so node identity follows the key. Index keys keep positional
  patching.
- Stateless components with `useEffect` inside keyed rows or conditionals get
  per-row keyed effects.
- Effect cleanup: a returned arrow runs before a deps-triggered rerun and when
  the component/row unmounts.
- Conditional state: a stateful component inside `&&` or `?:` keeps its own
  state while visible; hiding the branch drops the state, so re-showing starts
  fresh.
- Diagnostics: TSX parse errors and compile errors from JSX, hooks and effects
  carry `line:column` (`tardis check` also prefixes the file path).
- Controlled input: typing updates `value {text}`.
- Typing: a controlled textarea updates its status line.
- 1k rows: `Array.from` compiles to a native list and renders.
- Dynamic style expressions (for example striped row backgrounds) compile to
  `format!` style strings.
- `examples/compiled-tasks` combines components, children, effects, state
  arrays, `.map`, spread, filter and conditional text in one compiled app.
- `tardis new <dir>` writes a starter TSX app; `tardis check` validates TSX
  before a Cargo build.
- `useMemo` is lowered to a local expression and recomputed each render.
- `tardis pack` writes a standalone binary and a **9.5 MB** tarball; no Node.
- Stateless components with props expand into the parent tree.
- Conditional JSX (`&&`, ternary) adds/removes elements.

See [`BENCH-COMPILER.md`](BENCH-COMPILER.md) for the measured result.

## Gaps

- Components, props and `children` are inlined. Component `useState` and
  `useEffect` (with cleanup) work for static instances, keyed `.map` rows,
  conditional branches and stateless effects inside keyed rows. Effect bodies
  support one setter call plus one cleanup setter; timers and subscriptions are
  not implemented.
- `useEffect` works with dependency arrays and setter bodies in App and
  components. Derived `const` locals in App and component bodies are typed, scoped,
  rendered and capturable by handlers.
- No context, refs, Suspense or portals.
- Lists work through `Array.from`, literal `.map` and state `.map` with
  `(item, index)`. `.length`, `[...items, value]`, `.filter` and `.slice` work;
  slice indexes may be negative (`slice(0, -1)` drops the last item) and
  `slice()` copies.
  Object arrays support field access, nested objects and filtering but require a
  uniform field shape; pop is unsupported. A stateful row needs a stable `key`
  (or an index parameter); its state and effects are dropped when it unmounts.
  Explicit keys also move DOM nodes on reorder; index keys are positional.
- Conditional JSX and text work; multi-child conditional fragments do not.
- No npm or arbitrary JavaScript at runtime.
- No source maps, incremental compilation or hot reload.
- Diagnostics are line/column only; unsupported syntax does not print the
  offending source line yet.
- Generated Cargo projects reference the runtime by absolute path; this is a
  development prototype, not a published toolchain.

## Next

1. Fine-grained updates for large lists.
2. Multi-statement effect bodies, timers and subscriptions.
3. Array `pop`.
4. Source maps and source-line excerpts in diagnostics.
