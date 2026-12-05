# CONTEXT — self-contained handoff

## 1. PROJECT IN 5 LINES

`tardis` is a **desktop runtime**: a Rust window that renders HTML/CSS natively,
with React planned on top and **no webview**. Target stack: html5ever → Stylo →
Taffy → Parley → Vello, with Node + napi-rs for the JavaScript host. Current
milestone: **M0** — the spike renders eight CSS acceptance fixtures at Chrome
parity and presents them in a real winit window. The TSX framework is frozen in
`archive/` and is not part of the product.

## 2. ARCHITECTURE

### Target stack and why

| Stage | Target crate | Why |
|---|---|---|
| Parse | `html5ever` | The HTML5 parser browsers use; no hand-written tokenizer |
| Cascade | `Stylo` (Servo) | Real CSS parsing, selectors, specificity, inheritance |
| Layout | `Taffy` 0.5 | Flex + grid; already carrying the fixtures |
| Text | `Parley` | Rich shaping/line breaking; now in use |
| Paint | `Vello` | GPU 2D via wgpu; replaces tiny-skia's CPU raster |
| Window | `winit` + `softbuffer` | Native window, no webview |
| Host | Node + napi-rs | npm ecosystem; QuickJS stays a sandboxed mode later |

### Three fixed decisions (from docs/PIVOT.md)

1. **JS runs in Node via napi-rs**, not QuickJS — the npm ecosystem is the moat.
2. **The reconciler targets DOM nodes** (`div`, `span`, `input`, `img`), not
   custom primitives — keeps React libraries, CSS and Tailwind usable.
3. **CSS support is a published table** — v1: display block/flex, box model,
   borders/radius, backgrounds, typography, media queries, `:hover/:focus`,
   custom properties. Out of v1: 3D transforms, `perspective`, shadows.

### Exists now vs target

| Stage | In use today | Swap plan |
|---|---|---|
| Parse | **html5ever 0.39** via a small `TreeSink` in `src/html.rs` | unchanged |
| Cascade | Tag/class rule table in `main.rs` | Stylo (needs `cargo fetch`) |
| Layout | Taffy 0.5.2 — flex + grid | unchanged |
| Text | **Parley** 0.14 + Swash glyph raster | unchanged |
| Paint | tiny-skia 0.11.4 | Vello (needs `cargo fetch`) |
| Window | winit 0.29 + softbuffer | unchanged |
| Fonts | Bundled `native/crates/dom-spike/assets/LiberationSans-*.ttf` | same |

### Data flow

```
PAGE constants (real HTML) in main.rs
  → html::parse() with html5ever TreeSink -> Node{tag, class, text, children}
  → build(&node, &mut TaffyTree<String>) -> Option<NodeId>   (rules from class/tag)
  → tree.compute_layout_with_measure(...)                    (Parley measure)
  → boxes(...)                                               (affine world matrices)
  → paint(...) -> Pixmap + BoxInfo                           (tiny-skia)
  → render() writes PNG + JSON, or open_window() presents the same Pixmap
```

`BoxInfo` carries the absolute bounds, local size, affine matrix, class, text,
clip rect and colours. `hit_test` inverse-maps a point through `BoxInfo.matrix`.

### Key invariants

- **Transforms apply at paint, never layout.** `translate`, `scale`, `rotate`
  and `transform-origin` compose into one 2D affine matrix per node.
- **Fixed nodes ignore ancestors** and pin to the viewport at the 16 px inset.
- **Sticky nodes clamp to the nearest scrollport** after the scroll offset.
- **Scrolled JSON is viewport-relative**; content above the scrollport is negative.
- **Later class tokens win**, and classed text keeps a real box (padding/grid).
- **Bundled fonts only.** Never call `FontSystem::new()` (system scan).

## 3. REPO MAP

```
native/crates/dom-spike/       M0 renderer crate
  src/main.rs                  rules, layout, paint, transforms, window
  src/html.rs                  html5ever TreeSink -> Node
  assets/                      bundled Liberation Sans regular/bold
fixtures/css/                  8 acceptance fixtures (Chrome is ground truth)
scripts/e2e/css-fixtures.mjs   Chrome oracle (PNG + report.json)
scripts/e2e/spike-fixtures.mjs spike vs Chrome facts (8/8)
docs/                          PIVOT, CONTEXT, HANDOFF, DECISIONS, TODO
archive/                       frozen TSX framework + its docs (graveyard)
package.json                   only the spike/fixture commands; no npm deps
.github/workflows/desktop.yml  cargo test/clippy/release build
```

`archive/` is not built by CI and must not be used as a dependency. See
`archive/README.md`.

## 4. HOW TO RUN

Toolchain verified: `rustc 1.96.0`, `cargo 1.96.0`, `node v22.23.1`,
`Google Chrome 155.0.8059.84`. Playwright is loaded from the global npm root
(`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`); the repo has no
npm dependencies.

```sh
# box tree for one page
cd native && cargo run -q --offline -p dom-spike -- grid

# every page -> /tmp/spike-<name>.png
cd native && cargo run -q --offline -p dom-spike -- all

# real window (X11/Wayland)
cd native && cargo run -q --offline -p dom-spike -- --window grid

# headless window proof (this environment has no usable compositor capture)
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q --offline -p dom-spike -- --window grid

# gates
cd native && cargo test -q --offline --workspace        # 11 tests
cd native && cargo clippy -q --offline --workspace --all-targets -- -D warnings
node scripts/e2e/css-fixtures.mjs       # regenerate Chrome oracle
node scripts/e2e/spike-fixtures.mjs     # 8/8 against /tmp/fixtures/report.json
```

Measured in release, 1280×800 fixture page, bundled fonts: **0.01 s wall,
19.5 MB peak RSS**. A system font scan costs 0.06 s / 55.6 MB; don't do it.

## 5. FIXTURES AND THE ORACLE

Chrome is ground truth. `node scripts/e2e/css-fixtures.mjs` writes
`/tmp/fixtures/<name>.png` and `report.json` at 1280×800. Parity = every rect
within **0.5 px**.

| Fixture | Chrome fact | Spike |
|---|---|---|
| transform-translate | `.box` (40,40,120×80); `.moved` (100,150,120×80) | PASS |
| fixed-overlay | `.overlay` right 16, bottom 16 | PASS |
| sticky-top | `.bar` top 0 at window scroll 200 | PASS |
| sticky-in-transform | `.bar` top 0 at `.scroller` scroll 120 | PASS |
| grid-basic | cells (16,16)(436,16)(856,16)/(16,72)(436,72)(856,72) | PASS |
| grid-span | `.wide` (435,16,829×60); cells (16,16)(16,86)(435,86) | PASS |
| transform-nested | `.outer` (40,40,1800×75); `.inner` (70,40,150×75) | PASS |
| transform-rotate-hit | tile centre → `.tile` | PASS |

The pages are still **equivalents**: html5ever parses the markup, but the CSS
`<style>` block is not executed; the tag/class table supplies the properties.
The acceptance script runs each page and compares against the Chrome facts.

## 6. MILESTONES

**M0 — static page spike.** Status: **all eight fixtures pass**, html5ever parse,
Parley text and a real winit window are done; Stylo and Vello remain.
**M1 — interactive DOM.** Reconciler → nodes, `<input>` + IME, scroll, images; a
React todo list at 60 fps; 1k-row list. Not started.
**M2 — app shell.** napi host, `create-tardis-desktop`, Vite dev loop,
packaging. Not started.
**M3 — compatibility.** Forms, focus, a11y from the DOM, CSS table published.
Not started.
**M4 — benchmark vs Electron and Tauri** on one identical app; publish RSS,
cold start, installer size, losses included. Not started.

**Stop rule:** if M1 misses 60 fps on the 1k list or RSS exceeds 60 MB, drop the
HTML/CSS claim for v1.

## 7. IN-FLIGHT WORK

### done
- html5ever parse (2884e62): `src/html.rs` owns a small arena `TreeSink`, drops
  `head/style`, and keys elements by leaked `QualName` for the `ElemName` borrow.
- winit window (55a1800): the same pixmap as `-- all` goes through softbuffer.
- All eight fixtures (ac3945c, 2cb8ba7): grid, fixed, sticky, nested transforms,
  rotate hit testing; 11 tests and the Chrome comparator.
- Parley text (62b8697): `TextEngine` registers only the bundled Liberation fonts,
  uses 1.4 line-height, and Swash rasterizes the glyphs. Fixtures stay 8/8.

### not done — renderer swaps
- **Stylo**: not cached yet. Fetch it, then replace `rule_for`/`class_rule` with
  the real cascade; keep the same box tree and fixtures.
- **Vello**: swap tiny-skia; `paint()` is the seam. Vello's CPU path works
  without a GPU adapter; the GPU path needs one.

### next, not started
- M1: React reconciler → DOM nodes. This needs the Node/napi host first.
- `create-tardis-desktop`, Vite loop, packaging.
- AccessKit tree on the DOM, forms/focus compatibility.

## 8. DEPENDENCIES AND ENVIRONMENT

Cached (`~/.cargo/registry/cache/index.crates.io-*`):
`html5ever-0.39.0`, `markup5ever-0.39.0`, `tendril-0.5.1`, `taffy-0.5.2`,
`grid-0.14.0`, `parley-0.14.0`, `fontique-0.14.0`, `swash-0.1.19`,
`tiny-skia-0.11.4`, `winit-0.29.15`, `softbuffer-0.4.8`.
Not yet dependencies: **Stylo**, **Vello**; `cargo fetch` pulls them.
`markup5ever_rcdom` is not cached; `src/html.rs` replaces it with an arena sink.

Network: crates.io is reachable in this session (a test `cargo fetch` downloaded
`pretty_assertions` successfully). Stylo and Vello are simply not in the
project's dependency set yet. Fetch them in `native/` and vendor if you want
offline builds:

```sh
cd native && cargo fetch
# optional, for later offline builds:
cd native && cargo vendor vendor
```

Display: the session compositor is Wayland; X11 capture needs an Xvfb and
`WINIT_UNIX_BACKEND=x11` (see §4). No GPU is required for the current paint path.

## 9. CONVENTIONS

- Git: one-line messages `feat:` / `fix:` / `refactor:` / `test:` / `chore:` /
  `docs:`; no body, no Co-Authored-By, no attribution; never squash/rebase/force
  push; commit after every working change; `git status` clean at every stop.
- Every commit must pass: `cargo test --workspace`,
  `cargo clippy --workspace --all-targets -- -D warnings`, and
  `node scripts/e2e/spike-fixtures.mjs` when the renderer changes.
- Rust: 2021 edition, `-D warnings`, no `unwrap()` in library paths (the spike
  uses it at the top level only), comments explain *why*.
- Docs live in `docs/`; `docs/DECISIONS.md` is append-only numbered;
  update `docs/HANDOFF.md` at the end of every session.
- `archive/` is a graveyard: no features, no fixes, no dependencies on it.

## 10. KNOWN TRAPS

- `html5ever`'s `ElemName<'a>` borrows the element name. The arena stores leaked
  `QualName`s; one page is parsed per process. Do not turn `parse` into a loop
  without replacing that leak.
- The parser drops `head/style/meta/script`; CSS is still the tag/class table.
  A real `<style>` block will not affect layout until Stylo lands.
- Parley's `FontContext` scans system fonts by default. The spike builds a
  `Collection` with `system_fonts: false`, registers the two Liberation files and
  maps `sans-serif` to that family; missing this mapping falls back to no glyphs.
- Swash `Image.placement.top` is a baseline offset; blit at `y - top`, not `y`.
- Taffy flex items shrink by default. Scroller children need `flex_shrink: 0.0`
  or fixed heights compress.
- The spike viewport is 1280×800; fixed insets are `1280 - (x + w)` and
  `800 - (y + h)`.
- Transforms are affine at paint; glyphs stay upright under rotation. Hit
  testing inverse-maps the point and skips anonymous text nodes.
- Classed text must keep a box (`boxed: true`) or padding/grid placement is lost.
- Chrome oracle: keep `.bar`, `.scroller`, `.overlay`, `.cell`, `.moved`, `.tile`
  class names or the report has `null`.
- The session is Wayland; X11 capture needs `WINIT_UNIX_BACKEND=x11`,
  `DISPLAY=:65`, and a running Xvfb. `import` is unreliable here; PIL
  `ImageGrab.grab(xdisplay=':65')` and ffmpeg x11grab both work.
- `cargo clippy` from the repo root fails with `could not find Cargo.toml` —
  always `cd native` or pass `--manifest-path`.
- Shell `cd` persists between commands in this harness: prefer absolute paths.

## 11. FIRST 3 ACTIONS FOR THE NEXT AGENT

1. Run `cd native && cargo test -q --offline --workspace` and
   `node scripts/e2e/spike-fixtures.mjs`; both must pass 11 tests / 8 fixtures.
2. Read docs/HANDOFF.md. The next M0 work is Stylo → Vello; fetch the crates
   first. Do not touch `archive/`.
3. Replace the rule table with Stylo while keeping `spike-fixtures.mjs` green;
   then swap Vello behind `paint`.
