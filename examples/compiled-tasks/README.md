# Compiled tasks

A React TSX app compiled by Tardis to a native binary with no Node runtime.

It exercises components, `children`, `useState`, `useEffect`, state-array
`.map`, array spread and `.length`, conditional text, and style expressions.

```sh
cargo run --manifest-path compiler/Cargo.toml -- run examples/compiled-tasks/app.tsx
# screenshot
cargo run --manifest-path compiler/Cargo.toml -- run examples/compiled-tasks/app.tsx -- --screenshot /tmp/compiled-tasks.png
```
