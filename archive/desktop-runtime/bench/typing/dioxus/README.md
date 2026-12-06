# Dioxus Native typing app

The same controlled-textarea status page as `bench/typing/app.mjs`, written in
Dioxus 0.8 alpha with the CPU Dioxus Native renderer.

```sh
cargo build --release
DISPLAY=:67 ./target/release/tardis-typing-dioxus
```

Measured with the same XTEST harness as the React typing benchmark.
