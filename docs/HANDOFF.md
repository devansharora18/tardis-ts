# Handoff — desktop runtime

**Entry point: [docs/CONTEXT.md](CONTEXT.md)** — self-contained state, commands,
fixture facts and blockers.

## State

- Repo is **desktop-runtime-only.** Branch `main`, tree clean except the
  harness-managed `AGENTS.md` and `.agents/`.
- The TSX framework and its docs are frozen in `archive/`; CI does not build it.
- Active crate: `native/crates/dom-spike`. No npm dependencies at the root.

## Verified now

- `cargo test --offline --workspace`: **11 passed**.
- `cargo clippy --offline --workspace --all-targets -- -D warnings`: clean.
- `node scripts/e2e/spike-fixtures.mjs`: **8/8** fixtures match Chrome at 0.5 px.
- `cargo run -p dom-spike -- all` writes nine PNGs; `--window grid` opens a real
  winit window (verified on Xvfb, forced X11).
- Release fixture page: **0.01 s / 16.7 MB** with bundled fonts.
- html5ever 0.39 parses the pages; CSS is still a tag/class rule table.

## Blocked here, not blocked for you

`cargo fetch` times out in this environment. Stylo, Parley and Vello are not in
the registry cache. The exact host commands are under **Pivot M0 — remaining,
RUN ON HOST** in `docs/TODO.md`.

## Session log

- M0 fixtures — done — ac3945c, 2cb8ba7 (grid, fixed, sticky, nested transforms,
  rotate hit; 11 tests and the Chrome comparator).
- html5ever parse — done — 2884e62 (arena `TreeSink`; drops head/style).
- winit window — done — 55a1800 (softbuffer presents the same pixmap; Xvfb proof).
- Framework archived — done — `archive/` graveyard, desktop-only CI.

## Next three steps

1. Replace the tag/class table with **Stylo**; keep the eight fixture facts green.
2. Swap cosmic-text for **Parley** behind the measure/paint seam.
3. Swap tiny-skia for **Vello**, keeping a CPU fallback.

Stop rule: 60 fps on a 1k-row list and under 60 MB RSS, or the HTML/CSS claim
comes out of the pitch for v1.
