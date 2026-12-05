# TODO — desktop runtime

The active product is the desktop runtime. The frozen framework's backlog is in
`archive/docs/TODO-framework.md` and is not actionable here.

## RUN ON HOST — renderer swaps

`cargo fetch` times out in this environment. Stylo, Parley and Vello are not in
the local registry cache; html5ever, Taffy, cosmic-text, tiny-skia, winit and
softbuffer are.

```sh
cd native && cargo fetch
# optional, for later offline builds:
cd native && cargo vendor vendor

# after each swap:
cd native && cargo test --offline --workspace
cd native && cargo clippy --offline --workspace --all-targets -- -D warnings
node scripts/e2e/spike-fixtures.mjs   # must stay 8/8
```

1. **Stylo** — replace `rule_for`/`class_rule` with the real cascade. Parse the
   fixture `<style>` blocks; keep the same `Node` → `TaffyTree` shape.
2. **Parley** — replace cosmic-text behind `measure_text`; the fixture rects are
   the regression check.
3. **Vello** — replace tiny-skia behind `paint`; keep the CPU path as fallback.
   A GPU adapter is optional for the CPU path.

## RUN ON HOST — window smoke

The M0 window is fixed 1280×800 and does not handle resize yet.

```sh
cd native && cargo run -p dom-spike -- --window grid
# verify: window maps, paints the grid, closes on the window manager.
# On this Wayland session, X11 capture needs:
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q --offline -p dom-spike -- --window grid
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
