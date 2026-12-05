# Tardis

**A desktop runtime that renders HTML/CSS natively, with React on top and no
webview.** Electron's developer experience, Tauri's footprint, browser-grade
CSS.

Status: **M0 renderer spike.** The headless pipeline and a real window work; the
React/Node host, packaging and compatibility work have not started. The old TSX
framework is frozen in [`archive/`](archive/README.md).

## What works now

| Stage | Implementation |
|---|---|
| Parse | **html5ever** 0.39 (real HTML5 tree building) |
| Layout | **Taffy** 0.5.2 — flexbox + grid |
| Text | cosmic-text 0.12 (Parley is the target) |
| Paint | tiny-skia 0.11 CPU raster (Vello is the target) |
| Window | winit 0.29 + softbuffer, 1280×800 |
| A11y | not wired yet |

Eight CSS acceptance fixtures match Chrome at 1280×800 within 0.5 px: translate,
nested scale, rotated hit testing, fixed overlay, sticky in a window and in a
scroller, and two grid pages. The spike also parses the fixture markup with
html5ever; the CSS cascade is still a tag/class rule table until Stylo is
fetchable.

## Run it

Requires Rust 1.96+.

```sh
# Print the box tree for one page (transform, overlay, grid, grid-span,
# sticky, sticky-transform, nested, rotate)
cargo run -q --manifest-path native/Cargo.toml -p dom-spike -- grid

# Render every page to /tmp/spike-<name>.png
cargo run -q --manifest-path native/Cargo.toml -p dom-spike -- all

# Open a real window (X11/Wayland); close it to exit
cargo run -q --manifest-path native/Cargo.toml -p dom-spike -- --window grid

# Compare the spike against the Chrome facts in /tmp/fixtures/report.json
node scripts/e2e/spike-fixtures.mjs

# Regenerate the Chrome oracle (needs Chrome + global Playwright)
node scripts/e2e/css-fixtures.mjs
```

`npm run spike -- grid`, `npm run spike:all`, `npm run fixtures:spike` and
`npm run fixtures:chrome` are aliases for the same commands.

On a headless Linux host, run the window on Xvfb and force X11:

```sh
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q --manifest-path native/Cargo.toml -p dom-spike -- --window grid
```

## Repository map

```
native/crates/dom-spike/   M0 renderer: parse → layout → text → paint → window
fixtures/css/              eight Chrome acceptance pages
scripts/e2e/               Chrome oracle + spike comparator
docs/                      PIVOT, CONTEXT, HANDOFF, DECISIONS, TODO
archive/                   frozen TSX framework — graveyard, not built
```

## What is next

1. **Stylo** for the real cascade; replace the tag/class table.
2. **Parley** for text shaping/line breaking.
3. **Vello** for GPU paint, keeping the CPU path as fallback.
4. Then M1: React reconciler → DOM nodes, input/IME, scroll, images.

Networking is required for Stylo and Vello. The exact host commands and the
remaining blocked work are in [`docs/TODO.md`](docs/TODO.md). The stop rule is
still honest: 60 fps on a 1k-row list and under 60 MB RSS, or the HTML/CSS claim
comes out of the v1 pitch.

## License

MIT. See [LICENSE](LICENSE).
