# Tardis Compiler (alpha)

Write React TSX; compile it to a native binary with **no Node and no JavaScript
runtime**.

```sh
tardis new my-app                 # after: cargo install --path compiler
tardis run my-app/app.tsx
tardis check my-app/app.tsx
cargo run --manifest-path compiler/Cargo.toml -- run compiler/fixtures/counter.tsx
cargo run --manifest-path compiler/Cargo.toml -- build compiler/fixtures/list.tsx --out /tmp/tardis-list
cargo run --manifest-path compiler/Cargo.toml -- pack examples/compiled-tasks/app.tsx --out dist --name compiled-tasks
cargo install --path compiler       # binary name: tardis
```

The generated Cargo project points at this repo's
`native/crates/tardis-runtime`; install and run from the repo until the runtime
is published as a crate.

The generated app uses `native/crates/tardis-runtime` (Blitz + Vello CPU) and is
built with Cargo. The runtime binary is printed by `build`; `run` launches it.

## Supported today

- `export default function App()` with no props.
- Function components with destructured props and `children`, inlined at build time.
- Component `useState` with unique slots for static instances, plus per-row
  keyed state inside `.map` when the row has a `key` or an index parameter.
- Explicit row `key`s also move DOM nodes when the list reorders; index keys
  stay positional.
- `useEffect` with dependency arrays, setter-based bodies and a cleanup return,
  in App, components and keyed rows.
- `useState` with number, string, boolean, string-array or object-array literals.
- `.map` over a state string/object array or a literal array, rendered as a
  native list; supports `(item, index)` and `.field` access, plus filtering.
- `items.length`, `[...items, value]`, `items.filter(predicate)` and
  `items.slice(start, end)` updates. Slice indexes may be negative, and
  `slice()` copies the list.
- Derived locals such as `const done = tasks.filter(...)` in App and components;
  local lists can be mapped and used in handlers.
- `useMemo` as a pure derived local (recomputed each render; no cache).
- JSX intrinsic elements and fragments.
- Text interpolation, conditional and binary expressions.
- `onClick` / `onChange` / `onInput` handlers that call a state setter.
- `style={{ ... }}` objects with literal or expression values (camelCase →
  kebab-case, px units).
- `Array.from({ length: N }, (_, index) => <JSX />)` lists.
- Conditional JSX and text: `{condition && ...}` and `{condition ? ... : ...}`.

## Not supported yet

- Effect bodies with more than one setter call or arbitrary statements; context,
  refs, portals.
- `map` over runtime arrays, template literals, async code, npm imports.
- Dynamic style values, rich event objects, conditional fragments with multiple
  children.
- Source maps and hot reload. Diagnostics include `line:column` but do not map
  back to the generated Rust.

This is a compiler for a **React subset**, not full React compatibility. The
runtime has no JS engine; unsupported syntax fails at build time rather than
silently falling back.

## Pipeline

```
app.tsx
  → oxc parser
  → AppModel (states, elements, handlers)
  → Rust source (`Element::new(...)`, `Context::use_state`)
  → generated Cargo project
  → native binary
```

`tardis-runtime` owns a Blitz document, a small `Element` tree, typed signals and
a position-based patcher. The generated app is ordinary Rust and can be built
with `cargo build --release`.

`pack` copies the release binary to `dist/<name>` and writes `dist.tar.gz`.
No Node is bundled.

## Runtime flags

```sh
./tardis-generated-app                     # interactive window
./tardis-generated-app --dump-text         # print body text
./tardis-generated-app --screenshot out.png
./tardis-generated-app --click-text increment
./tardis-generated-app --input-text hello
```

`TARDIS_READY=1 ./tardis-generated-app` prints `READY` after the first render for
startup measurements.

## Tests

```sh
cargo test --manifest-path compiler/Cargo.toml
cargo test --manifest-path native/Cargo.toml -p tardis-runtime
```
