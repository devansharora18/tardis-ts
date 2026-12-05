# Recon — desktop runtime

## Current tree

- Active crate: `native/crates/dom-spike` (M0).
- `src/html.rs`: html5ever arena `TreeSink` → `Node`.
- `src/main.rs`: tag/class rules, Taffy layout, Parley text with Swash glyphs,
  tiny-skia paint, affine transforms, scroll/sticky/fixed passes, hit testing,
  winit window.
- `fixtures/css/`: eight Chrome acceptance pages.
- `scripts/e2e/css-fixtures.mjs`: Chrome oracle; `spike-fixtures.mjs`: comparator.
- `archive/`: frozen TSX framework; not built, not a dependency.

## Baseline (before the next change)

```sh
cd native && cargo test -q --offline --workspace   # 11 passed
cd native && cargo clippy -q --offline --workspace --all-targets -- -D warnings
node scripts/e2e/spike-fixtures.mjs                # 8/8
```

## Risks / assumptions

- CSS is a hand-written tag/class table; any new fixture property is a code
  change until Stylo lands.
- html5ever names are leaked per parsed page; parsing is one page per process.
- Stylo and Vello are not yet dependencies; crates.io is reachable, so fetch
  them before the next renderer swaps.
- Window verification on this host is Wayland; Xvfb + forced X11 is the capture
  path.
- `archive/` must remain untouched and out of CI.
