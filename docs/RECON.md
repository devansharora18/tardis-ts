# Recon — desktop runtime

## Current tree

- **Primary:** `native/crates/blitz-spike` — real fixture HTML/CSS through
  `blitz-dom`/`blitz-html` (Stylo + Taffy + Parley), `blitz-paint` into
  `anyrender_vello_cpu`, winit + softbuffer. `apply_sticky` covers Blitz's
  missing sticky pass.
- **Reference:** `native/crates/dom-spike` — hand-built html5ever TreeSink,
  tag/class rules, Taffy 0.5, Parley + Swash, tiny-skia, affine transforms,
  scroll/sticky/fixed passes, hit testing.
- `native/assets/`: bundled Liberation Sans regular/bold for both crates.
- `fixtures/css/`: eight real Chrome acceptance pages.
- `scripts/e2e/css-fixtures.mjs`: Chrome oracle; `spike-fixtures.mjs`: reference
  comparator.
- `archive/`: frozen TSX framework; not built, not a dependency.

## Baseline

```sh
cd native && cargo test -q --offline --workspace   # 20 passed (9 + 11)
cd native && cargo clippy -q --offline --workspace --all-targets -- -D warnings
node scripts/e2e/spike-fixtures.mjs                # 8/8 reference
cargo run -q -p blitz-spike -- all                 # 8 real fixture PNGs
```

## Risks / assumptions

- Blitz has no sticky scroll pass; the local patch shifts both layout copies and
  must run after resolve, not before.
- Taffy is pinned to 0.16.0 without default features; 0.16.1 breaks
  `stylo_taffy 0.3-beta` with `float`/`clear`.
- Parley is pinned to 0.13 across both crates to avoid `icu_segmenter` 2.3/2.4
  conflicts.
- Vello GPU is wired for headless images; the window surface needs DRI3.
  `anyrender_vello_cpu` stays the fallback.
- napi-rs host: `renderHtml`/`renderHtmlGpu`; `@tardis/react` renders, updates,
  dispatches programmatic clicks/scrolls. `NativeWindow` runs the same React tree
  in a native winit thread; clicks and controlled input events flow through
  `pollEvent()`. One window per process on Linux.
- Native `blitz-shell` window handles real input for HTML forms; React IME and
  selection are not wired yet.
- `scripts/build-node.mjs` builds the `node` feature and copies
  `libblitz_spike.*` to `node/tardis.node`; the addon is ignored by git.
- Window verification on this host is Wayland; Xvfb + forced X11 is the capture
  path.
- `archive/` must remain untouched and out of CI.
