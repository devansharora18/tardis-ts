# Plan — M0 completion and M1

## Done

1. html5ever parse through a small `TreeSink` (`2884e62`).
2. All eight CSS fixtures at Chrome parity, 0.5 px (`ac3945c`, `2cb8ba7`).
3. winit + softbuffer window presenting the same pixmap (`55a1800`).
4. Framework moved to `archive/`; CI is desktop-only.

## Next (ordered)

1. **Stylo cascade** — replace `rule_for`/`class_rule` with `stylo`; keep the
   `Node`/`TaffyTree` shape and the eight fixture facts as the net. Blocked:
   crate not cached, `cargo fetch` needed.
2. **Parley text** — swap cosmic-text behind `measure_text` and `paint`; the
   fixture text rects are the regression check. Blocked: crate not cached.
3. **Vello paint** — swap tiny-skia behind `paint`; keep a CPU fallback. Blocked:
   crate not cached.
4. **M1 host** — Node + napi-rs, React reconciler → DOM ops, `<input>`/IME,
   scroll, images. Acceptance: 1k rows at 60 fps and RSS < 60 MB.
5. **M2 shell** — `create-tardis-desktop`, Vite dev loop, packaging;
   `npx create-tardis-desktop` to a dev window in < 60 s.
6. **M3 compatibility** — forms, focus, AccessKit over the DOM, published CSS
   table.
7. **M4 benchmark** — one app on Electron, Tauri and Tardis; publish RSS, cold
   start, installer size, losses included.

## Gate values

- Fixture parity: every rect within **0.5 px** of Chrome at 1280×800.
- Release fixture page: **0.01 s / 16.7 MB** (bundled fonts).
- M1 stop rule: **60 fps** on a 1k-row list and **RSS < 60 MB**, or the HTML/CSS
  claim leaves the v1 pitch.
- One commit per logical change; `cargo test`, clippy, and
  `node scripts/e2e/spike-fixtures.mjs` green before each renderer commit.
