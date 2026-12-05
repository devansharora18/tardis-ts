# Handoff — pivot to a desktop HTML/CSS runtime

**Entry point: [docs/CONTEXT.md](CONTEXT.md)** — self-contained state, commands, fixture ground truth and in-flight work.

## State

- Repo `devansharora18/tardis-ts`, branch `main`, tree clean except the
  harness-managed `AGENTS.md` and `.agents/`.
- The framework (TSX compiler, signals, examples, site) still builds and passes
  its suite; it is **frozen**, not removed. See [PIVOT.md](PIVOT.md).
- Pivot design, research and milestones: [PIVOT.md](PIVOT.md). Routing:
  [ROUTING.md](ROUTING.md). Remaining work: [TODO.md](TODO.md).

## Verified now

- `cargo test --offline --workspace` and
  `cargo clippy --offline --workspace --all-targets -- -D warnings`: clean;
  `dom-spike` has 9 fixture tests.
- `node scripts/e2e/spike-fixtures.mjs`: 8/8 fixtures match the Chrome facts at
  0.5 px.
- JS: 235 tests, `tsc`, `typecheck:apps`, landing parity (13 px of 4.33 M),
  WCAG AA on `/` and `/docs/`.
- Spike `native/crates/dom-spike`: 1280×800 fixture page → parse → Taffy layout →
  cosmic-text measure → tiny-skia paint → `/tmp/spike.png`, **0.01 s / 14.8 MB**
  with bundled fonts (55.6 MB / 0.06 s with a system font scan). `-- all` writes
  one PNG per fixture; grid, sticky, fixed and 2D transforms are in the subset.
- CSS acceptance fixtures: `fixtures/css/*.html` render in Chrome;
  `node scripts/e2e/css-fixtures.mjs` records PNGs and the facts to match,
  written into PIVOT.md.

## Blocked here, not blocked for you

crates.io times out from this environment. `html5ever 0.39.0` is cached but
`markup5ever_rcdom` is not, so the parser swap needs a small `TreeSink` or a
networked host; Stylo and Vello cannot be fetched at all. Commands are in TODO.md
under **Pivot M0 — RUN ON HOST**.

## Session log

- STEP 1 transform-translate — done — c49d007 (moved box at 100,150, matches Chrome)
- STEP 1 fixed — done — d3a505e (overlay insets 16/16; text and view nodes pinned; 2 tests)
- M0 CSS fixtures — done — ac3945c, 2cb8ba7 (8/8 at 1280×800; grid, sticky,
  nested scale, rotate hit; 9 tests and a Chrome-report comparator)

## Next three steps

1. Replace the spike's fixture tokenizer with `html5ever` (write the `TreeSink`;
   rcdom is not cached).
2. Replace the tag→rule table with `stylo` (cascade), keeping the same box tree.
3. Paint through `vello` and compare against the eight fixtures' recorded facts.

Stop rule: 60 fps on a 1k-row list and under 60 MB RSS, or the HTML/CSS claim
comes out of the pitch for v1.
