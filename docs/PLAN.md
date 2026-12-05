# Plan — M0 completion and M1

## Done

1. html5ever parse through a small `TreeSink` (`2884e62`).
2. All eight CSS fixtures at Chrome parity, 0.5 px (`ac3945c`, `2cb8ba7`).
3. winit + softbuffer window presenting the same pixmap (`55a1800`).
4. Parley text shaping and Swash glyph raster (`62b8697`).
5. Framework moved to `archive/`; CI is desktop-only.

## Next (ordered)

1. **Stylo cascade** — replace `rule_for`/`class_rule` with `stylo`; keep the
   `Node`/`TaffyTree` shape and the eight fixture facts as the net. Needs
   `cargo fetch`.
2. **Vello paint** — swap tiny-skia behind `paint`; keep a CPU fallback. Needs
   `cargo fetch`.
3. **M1 host** — Node + napi-rs, React reconciler → DOM ops, `<input>`/IME,
   scroll, images. Acceptance: 1k rows at 60 fps and RSS < 60 MB.
4. **M2 shell** — `create-tardis-desktop`, Vite dev loop, packaging;
   `npx create-tardis-desktop` to a dev window in < 60 s.
5. **M3 compatibility** — forms, focus, AccessKit over the DOM, published CSS
   table.
6. **M4 benchmark** — one app on Electron, Tauri and Tardis; publish RSS, cold
   start, installer size, losses included.

## Gate values

- Fixture parity: every rect within **0.5 px** of Chrome at 1280×800.
- Release fixture page: **0.01 s / 19.5 MB** (bundled fonts).
- M1 stop rule: **60 fps** on a 1k-row list and **RSS < 60 MB**, or the HTML/CSS
  claim leaves the v1 pitch.
- One commit per logical change; `cargo test`, clippy, and
  `node scripts/e2e/spike-fixtures.mjs` green before each renderer commit.
