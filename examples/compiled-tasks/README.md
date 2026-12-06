# Compiled tasks

A React TSX app compiled by Tardis to a native binary with no Node runtime.

It exercises components, `children`, `useState`, `useEffect`, object state
arrays, `.map`, `.length`, spread, filter and field access, conditional text,
and style expressions.

```sh
cargo run --manifest-path compiler/Cargo.toml -- run examples/compiled-tasks/app.tsx
# screenshot
cargo run --manifest-path compiler/Cargo.toml -- run examples/compiled-tasks/app.tsx -- --screenshot /tmp/compiled-tasks.png
```
