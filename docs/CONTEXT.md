# CONTEXT — self-contained handoff

## 1. PROJECT IN 5 LINES

`tardis-ts` was a TSX framework with its own compiler; it is now **frozen** and
the repo is pivoting to a **desktop runtime**: a Rust window + Node host that
renders **HTML/CSS** natively (no webview), with React on top. Target stack:
html5ever → Stylo → Taffy → Parley → Vello. Current milestone: **M0** — the
pipeline `native/crates/dom-spike` renders a fixture page to PNG + JSON rects.
STEP 1 `fixed` is done (`d3a505e`); see docs/HANDOFF.md for the next step.

## 2. ARCHITECTURE

### Target stack and why

| Stage | Target crate | Why |
|---|---|---|
| Parse | `html5ever` | The HTML5 parser browsers use; no hand-written tokenizer |
| Cascade | `Stylo` (Servo) | Real CSS parsing, selectors, specificity, inheritance |
| Layout | `Taffy` 0.5 | Already in use; flex + grid; the framework's own layout crate |
| Text | `Parley` | Successor to cosmic-text with better shaping/line breaking |
| Paint | `Vello` | GPU 2D via wgpu; replaces tiny-skia's CPU raster |

### Three architecture decisions (from docs/PIVOT.md, restated)

1. **JS runs in Node via napi-rs**, not QuickJS — the npm ecosystem is the
   reason people pick Electron. QuickJS stays a sandboxed mode later.
2. **The reconciler targets DOM nodes** (`div`, `span`, `input`, `img`), not
   custom primitives — keeps React libraries and CSS/Tailwind possible, which
   React Native's primitive model forbids.
3. **CSS support is a published table** — v1: display block/flex, box model,
   borders/radius, backgrounds, typography, media queries, `:hover/:focus`,
   custom properties. Out of v1: grid was listed out but Taffy has it; 3D
   transforms, `perspective`, and shadows are out.

### Exists now vs target

| Stage | In use today | Swap plan |
|---|---|---|
| Parse | Hand tokenizer `parse()` in `main.rs` (tags + `class` attr only) | html5ever 0.39.0 (in the local cargo cache) |
| Cascade | `rules()` / `rule_for(tag, class)` tables | Stylo (not cached — needs network) |
| Layout | Taffy 0.5.2 | unchanged |
| Measure | cosmic-text 0.12.1 via `font_system()` + measure callback | Parley |
| Paint | tiny-skia 0.11.4 (`Pixmap`, `blit()`) | Vello (not cached — needs network) |
| Fonts | Bundled `../core/assets/LiberationSans-{Regular,Bold}.ttf` via `include_bytes!` | same |

### Data flow through `native/crates/dom-spike/src/main.rs`

```
PAGE / TRANSFORM_PAGE / OVERLAY_PAGE (const &str)
  → parse(source) -> Node{tag, class, text, children}
  → build(&node, &mut TaffyTree<String>) -> Option<NodeId>        (styles from rule_for)
  → tree.compute_layout_with_measure(...)                           (cosmic-text measure closure)
  → boxes(&tree, root, 0, 0, &mut Vec<(f32,f32,f32,f32,String)>)    (absolute rects)
  → render(&tree, root, "/tmp/spike.png")                           (tiny-skia paint + JSON dump)
```

Node context strings: `tag:<tag>|<dx>,<dy>` for leaves, `tag:<tag>|fixed` planned
(see §7), `text:<font_size>:<text>` for text leaves. `boxes()` strips prefixes.

### Key invariants

- **Transforms apply at paint, never layout.** `dx/dy` from `.moved` is added in
  `boxes()`, not in Taffy styles.
- **Later class tokens win.** `class="box moved"` resolves `.moved` (rfind over
  tokens in `rule_for_class`).
- **Absolute rects.** Taffy `location` is parent-relative; `boxes()` accumulates.
- **Text width + 2 px at paint.** Taffy rounds to whole pixels; without slack the
  last glyph wraps onto a hidden line.
- **Bundled fonts only.** Never call `FontSystem::new()` (system scan).

## 3. REPO MAP

```
docs/                     PIVOT.md, CONTEXT.md (this file), HANDOFF.md, TODO.md,
                          ROUTING.md, DECISIONS.md, UX-AUDIT.md, RECON.md, PLAN.md
fixtures/css/             8 acceptance fixtures (fixed-overlay.html, grid-basic.html,
                          grid-span.html, sticky-in-transform.html, sticky-top.html,
                          transform-nested.html, transform-rotate-hit.html,
                          transform-translate.html)
scripts/e2e/              css-fixtures.mjs (Chrome oracle), parity.mjs, contrast.mjs,
                          audit.mjs, buttons.mjs
native/crates/core/       scene, text (cosmic-text), paint (tiny-skia), accesskit
native/crates/js/         QuickJS host (rquickjs)
native/crates/cli/        native binary entry
native/crates/bench/      benchmarks
native/crates/dom-spike/  M0 spike (this milestone)
site/                     landing (Tardis port), landing-next (Next.js reference), docs app, pages/
examples/                 frozen framework examples (calculator/ and starter/ are multi-file)
test/                     vitest suites (JS side)
node_modules/, dist/, target/, site/*/out/, site/landing-next/{.next,node_modules}/
                          generated / ignored
```

## 4. HOW TO RUN

Toolchain verified: `rustc 1.96.0`, `cargo 1.96.0`, `node v22.23.1`,
`Google Chrome 155.0.8059.84`. Playwright:
`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`.
No environment variables are required; proxies are not set.

```sh
# build + run the spike (offline; all crates in the local cache)
cd native && cargo run -q --offline -p dom-spike
# → {"boxes":[{"label":"","x":0,"y":0,"w":1280,"h":386}, …]}
# → wrote /tmp/spike.png (14 boxes)

cd native && cargo run -q --offline -p dom-spike -- transform
# → {"boxes":[… {"label":"moved","x":100,"y":150,"w":120,"h":80}]}   (Chrome matches)

cd native && cargo run -q --offline -p dom-spike -- all
# → writes /tmp/spike-{page,transform,overlay,grid,grid-span,sticky,
#   sticky-transform,nested,rotate}.png

# gates
cd native && cargo test -q --offline --workspace        # ok (9 dom-spike tests)
cd native && cargo clippy -q --offline --workspace --all-targets -- -D warnings   # clean
npx vitest run            # 47 files, 235 tests passed
npx tsc --noEmit          # clean
npm run typecheck:apps    # clean
node scripts/e2e/parity.mjs    # 13 px of 4.33 M, 13 of 4.27 M, 15 of 2.30 M (pass)
node scripts/e2e/contrast.mjs "$PWD/site/dist"   # ✓ / and ✓ /docs/
node scripts/e2e/css-fixtures.mjs                # 8 fixtures, no errors; writes /tmp/fixtures
node scripts/e2e/spike-fixtures.mjs              # 8/8 spike pages match Chrome
```

Measured in the spike (release build, `--release`, fixture page, 1280×800): **0.01 s
wall, 14.8 MB peak RSS** with bundled fonts; **0.06 s, 55.6 MB** when
`FontSystem::new()` scans system fonts.

## 5. FIXTURES AND THE ORACLE

Chrome is ground truth. Regenerate with `node scripts/e2e/css-fixtures.mjs`
(writes `/tmp/fixtures/<name>.png` and `/tmp/fixtures/report.json`). Parity =
every rect within **0.5 px** of Chrome.

| Fixture | File | Chrome ground truth (1280×800, scrolled as noted) | Spike | Test |
|---|---|---|---|---|
| transform-translate | fixtures/css/transform-translate.html | `.box` (40,40,120×80); `.moved` (100,150,120×80) | **PASS** | `transform_translate_matches_chrome` |
| fixed-overlay | fixtures/css/fixed-overlay.html | `.overlay` right 16, bottom 16 after scrollY 200 | **PASS** | `fixed_overlay_pins_to_the_viewport` + view-node test |
| sticky-top | fixtures/css/sticky-top.html | `.bar` top = 0 at scrollY 200 | **PASS** | `sticky_top_pins_the_bar_at_window_scroll` |
| sticky-in-transform | fixtures/css/sticky-in-transform.html | `.bar` top = 0 at `.scroller.scrollTop = 120` | **PASS** | `sticky_inside_a_scroller_pins_to_its_top` |
| grid-basic | fixtures/css/grid-basic.html | cells at (16,16) (436,16) (856,16) / (16,72) (436,72) (856,72) | **PASS** | `grid_basic_matches_chrome` |
| grid-span | fixtures/css/grid-span.html | `.wide` (435,16,829×60); cells (16,16) (16,86) (435,86) | **PASS** | `grid_span_matches_chrome` |
| transform-nested | fixtures/css/transform-nested.html | `.outer` (40,40,1800×75); `.inner` (70,40,150×75) | **PASS** | `nested_scale_matches_chrome` |
| transform-rotate-hit | fixtures/css/transform-rotate-hit.html | `elementFromPoint` at tile centre → `.tile` | **PASS** | `rotated_tile_centre_hits_the_tile` |

`node scripts/e2e/spike-fixtures.mjs` runs the spike per page and compares all
eight against `/tmp/fixtures/report.json` at 0.5 px; it prints `8/8`.

The spike still renders *equivalents*, not the fixture files: its tokenizer
understands tags + `class` only, so each page constant repeats the fixture's
markup and the tag/class rule table stands in for the `<style>` block. Replacing
that with html5ever + Stylo is the next M0 step.

## 6. MILESTONES

**M0 — static page spike.** HTML+CSS → winit window via the stack; record cold
start and RSS. Status: all eight CSS fixtures pass headlessly at Chrome parity
(parse → Taffy → cosmic-text → tiny-skia), numbers recorded. Remaining: html5ever
swap (needs a `TreeSink`; `markup5ever_rcdom` is not cached), Stylo swap (2–3
commits, network), Vello swap (2–3, network), then window host (2).
**M1 — interactive DOM.** Reconciler → nodes, `<input>` + IME, scroll, images; a
React todo list at 60 fps; 1k-row list. Not started. (3–4 commits per item.)
**M2 — app shell.** napi host, `create-tardis-desktop`, Vite dev loop,
packaging. Not started.
**M3 — compatibility.** Forms, focus, a11y from the DOM, CSS table published.
Not started.
**M4 — benchmark vs Electron and Tauri** on one identical app; publish RSS,
cold start, installer size, losses included. Not started.

**Stop rule:** if M1 misses 60 fps on the 1k list or RSS exceeds 60 MB, drop the
HTML/CSS claim for v1.

## 7. IN-FLIGHT WORK

### css fixtures — done (`ac3945c`, `2cb8ba7`)
All eight fixtures pass at the Chrome 1280×800 facts. The subset now includes
Taffy grid (`repeat(3, 1fr)`, `grid-auto-rows`, `span 2`), a headless scroll pass
(window 200 / scroller 120) that clamps sticky boxes to the nearest scrollport
and clips scroller content, and a 2D affine stack at paint (`translate`, `scale`,
`rotate`, `transform-origin`) with `hit_test` inverting it. `-- all` renders one
PNG per page; `scripts/e2e/spike-fixtures.mjs` compares the box JSON with
`/tmp/fixtures/report.json`. Known limits: glyphs are not rotated (the tile's
text stays upright), sticky clamps the top only, and padding is uniform.

### html5ever — not started
`html5ever 0.39.0`, `markup5ever` and `tendril` are cached, but
`markup5ever_rcdom` is not. Either write a minimal `TreeSink` over the spike's
`Node` arena or vendor rcdom on a networked host. Until then the page constants
in `main.rs` stand in for the fixture HTML.

### Stylo / Vello — blocked
Neither is in the local registry cache, and `cargo fetch` times out. On a
networked host: `cd native && cargo fetch`, then swap the tag/class table for
Stylo and tiny-skia for Vello one stage at a time. The eight fixture facts and
the PNGs are the regression net for both swaps.

## 8. DEPENDENCIES AND ENVIRONMENT

Cached (`~/.cargo/registry/cache/index.crates.io-1949cf8c6b5b557f/`):
`html5ever-0.39.0.crate`, `markup5ever-0.39.0.crate`, `tendril-0.5.1.crate`,
`cssparser-0.37.0.crate`, `selectors-0.38.0.crate`, `taffy-0.5.2.crate`,
`cosmic-text-0.12.1.crate`, `tiny-skia-0.11.4.crate`, `grid-0.14.0.crate`.
`taffy 0.5.2`'s default `grid` feature resolves to the cached `grid 0.14.0`, so
grid works offline.
Not cached: **stylo**, **vello** (and any Servo crates),
`markup5ever_rcdom-0.x`.

Network status: `cargo fetch` fails here — downloads time out
(`curl failed … Timeout was reached`). On a networked host run:

```sh
cd native && cargo fetch
# then, to work offline from a vendored tree:
cd native && cargo vendor vendor
```

Display/GPU: none required for the spike; Vello needs a GPU adapter for the GPU
path (CPU path exists). Any GUI window work is host-only.

## 9. CONVENTIONS

- Git: one-line messages `feat:` / `fix:` / `test:` / `chore:` / `docs:`; no
  body, no Co-Authored-By, no attribution; never squash/rebase/force-push;
  commit after every working change; `git status` clean at every stop.
- Every commit must pass: `cargo test`, `cargo clippy -D warnings`, `vitest`,
  `tsc`, `typecheck:apps`.
- Rust: 2021 edition, `-D warnings`, no `unwrap()` in library paths (the spike
  uses it at the top level only), comments explain *why*.
- Docs live in `docs/`; `docs/DECISIONS.md` is an append-only numbered table;
  update `docs/HANDOFF.md` at the end of every session.
- JS side (`site/`, `examples/`, `scripts/e2e`) is frozen framework code — do
  not regress its tests.

## 10. KNOWN TRAPS

- `FontSystem::new()` costs ~45 MB and ~50 ms; use bundled fonts (§4 numbers).
- Taffy returns parent-relative `location`; forgetting to accumulate produced
  boxes stacked at (0,0) (`6ba49ce` fixed it).
- Taffy flex items shrink by default. A scroller with fixed-height children
  needs `flex_shrink: 0.0`, or the children compress to the scroller height and
  the sticky scroll test measures the wrong heights.
- Taffy rounds measured widths down; shape text at `width + 2` or the last glyph
  wraps invisibly (`e9863c0`).
- `class="a b"` must match any token, and the **last** matching token wins.
- Node contexts are plain `String`s; prefixes (`tag:`, `text:`) must be stripped
  before painting or labels render as `text:Tardis`.
- The spike viewport is 1280×800 so grid facts compare with Chrome without
  rescaling; fixed insets are `1280 - (x + w)` and `800 - (y + h)`.
- Transforms are an affine stack at paint. Rotated text is positioned through
  the matrix but glyphs stay upright; `hit_test` inverse-maps the point and
  skips anonymous text nodes, which is why the tile returns `.tile`.
- Scrolled box JSON is viewport-relative: content above the scrollport has a
  negative `y`. The renderer clips scroller content to the container rect.
- `cargo clippy` run from the repo root fails with `could not find Cargo.toml` —
  always `cd native` first.
- Chrome oracle: it scrolls before measuring (`window 200` / `.scroller 120`);
  fixtures must keep those class names (`.bar`, `.scroller`, `.overlay`, `.cell`,
  `.moved`, `.tile`) or the report shows `null`.
- Playwright is not a project dependency; it is loaded from the global npm root
  (`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`).
- Shell `cd` persists between commands in this harness: prefer absolute paths.

## 11. FIRST 3 ACTIONS FOR THE NEXT AGENT

1. Run `cd native && cargo test -q --offline --workspace` and
   `node scripts/e2e/spike-fixtures.mjs`; both must report 8/8. Then
   `cd native && cargo run -q --offline -p dom-spike -- all` and open
   `/tmp/spike-grid.png` and `/tmp/spike-rotate.png`.
2. Read docs/HANDOFF.md. The next M0 item is the html5ever swap: write a minimal
   `TreeSink` (rcdom is not cached) or vendor it on a networked host.
3. Stylo and Vello need network; while offline, keep the fixture facts and PNG
   comparison as the regression net and do not regress the frozen JS suite.
