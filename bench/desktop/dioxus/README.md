# Dioxus Native benchmark app

The same 1,000-row page as `bench/desktop/app.mjs`, written in Dioxus 0.8 alpha
and rendered with **Dioxus Native** on the same Blitz 0.3 + Vello CPU stack as
Tardis. It is an apples-to-apples renderer comparison with a Rust host instead
of Node/React.

```sh
cargo build --release
DISPLAY=:67 ./target/release/tardis-bench-dioxus
```

The app prints `READY` after the first Dioxus render. `scripts/bench-dioxus.mjs`
uses that marker and an external X11 capture; see `docs/BENCH-DIOXUS.md`.
