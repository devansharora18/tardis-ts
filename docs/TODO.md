# TODO — desktop runtime

The active product is the desktop runtime. The frozen framework's backlog is in
`archive/docs/TODO-framework.md` and is not actionable here.

## Next — Vello GPU

The CPU path is complete. Add `anyrender_vello` (wgpu) for the window and keep
`anyrender_vello_cpu` as the headless/fallback path. Acceptance: the same eight
fixtures paint in the window, and the CPU path still runs on hosts without a GPU.

```sh
cd native && cargo fetch
# after the swap:
cd native && cargo test --offline --workspace
cd native && cargo clippy --offline --workspace --all-targets -- -D warnings
node scripts/e2e/spike-fixtures.mjs   # reference pipeline must stay 8/8
```

## RUN ON HOST — window smoke

The M0 window is fixed 1280×800 and does not handle resize yet.

```sh
cd native && cargo run -p blitz-spike -- --window grid-basic
# verify: window maps, paints the real fixture, closes on the window manager.
# On this Wayland session, X11 capture needs:
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q -p blitz-spike -- --window grid-basic
```

## M1 — interactive DOM

- Node + napi-rs host; React reconciler → DOM ops.
- `<input>` + IME, focus, selection, scroll, images.
- Resize/relayout in the winit window.
- Acceptance: React todo list, 1k-row list at **60 fps**, RSS **< 60 MB**.
  If either misses, drop the HTML/CSS claim from the v1 pitch.

## M2 — app shell

- `create-tardis-desktop`, Vite dev loop, packaging.
- Acceptance: `npx create-tardis-desktop` → dev window in **under 60 s**.

## M3 — compatibility

- Forms, focus and AccessKit over the DOM tree.
- Publish the CSS support table; keyboard-only todo app.

## M4 — benchmark

- One identical app on Electron, Tauri and Tardis.
- Publish RSS, cold start, installer size and losses included.
