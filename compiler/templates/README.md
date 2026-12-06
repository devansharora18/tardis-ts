# My Tardis app

`app.tsx` is React TSX. Tardis compiles it to a native binary; there is no Node
runtime in the produced app.

```sh
tardis run app.tsx
tardis build app.tsx
tardis pack app.tsx --out dist --name my-app
```

The compiler must be run from the Tardis repo until `tardis-runtime` is
published; the generated Cargo project references that runtime by path.
