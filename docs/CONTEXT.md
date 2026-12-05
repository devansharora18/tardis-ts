# CONTEXT — self-contained handoff

## 1. PROJECT IN 5 LINES

`tardis-ts` was a TSX framework with its own compiler; it is now **frozen** and
the repo is pivoting to a **desktop runtime**: a Rust window + Node host that
renders **HTML/CSS** natively (no webview), with React on top. Target stack:
html5ever → Stylo → Taffy → Parley → Vello. Current milestone: **M0** — the
pipeline `native/crates/dom-spike` renders a fixture page to PNG + JSON rects.
Single next item: **STEP 1 `fixed` fixture** (pin `position: fixed` boxes to the
viewport; Chrome ground truth = right 16, bottom 16).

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
# → {"boxes":[{"label":"Tardis","x":16,"y":16,"w":61,"h":32}, …]}
# → wrote /tmp/spike.png (14 boxes)

cd native && cargo run -q --offline -p dom-spike -- transform
# → {"boxes":[… {"label":"div","x":100,"y":150,"w":120,"h":80}]}   (Chrome matches)

# gates
cd native && cargo test -q --offline --workspace        # ok
cd native && cargo clippy -q --offline --workspace --all-targets -- -D warnings   # clean
npx vitest run            # 47 files, 235 tests passed
npx tsc --noEmit          # clean
npm run typecheck:apps    # clean
node scripts/e2e/parity.mjs    # 13 px of 4.33 M, 13 of 4.27 M, 15 of 2.30 M (pass)
node scripts/e2e/contrast.mjs "$PWD/site/dist"   # ✓ / and ✓ /docs/
node scripts/e2e/css-fixtures.mjs                # 8 fixtures, no errors; writes /tmp/fixtures
```

Measured in the spike (release build, `--release`, fixture page): **0.01 s wall,
11.0 MB peak RSS** with bundled fonts; **0.06 s, 55.6 MB** when
`FontSystem::new()` scans system fonts.

## 5. FIXTURES AND THE ORACLE

Chrome is ground truth. Regenerate with `node scripts/e2e/css-fixtures.mjs`
(writes `/tmp/fixtures/<name>.png` and `/tmp/fixtures/report.json`). Parity =
every rect within **0.5 px** of Chrome.

| Fixture | File | Chrome ground truth (1280×800, scrolled as noted) | Spike | Test |
|---|---|---|---|---|
| transform-translate | fixtures/css/transform-translate.html | `.box` (40,40,120×80); `.moved` (100,150,120×80) | **PASS** | none yet — verified by `cargo run … -- transform` output |
| fixed-overlay | fixtures/css/fixed-overlay.html | `.overlay` right 16, bottom 16 after scrollY 200 | NOT STARTED | — |
| sticky-top | fixtures/css/sticky-top.html | `.bar` top = 0 at scrollY 200 | NOT STARTED | — |
| sticky-in-transform | fixtures/css/sticky-in-transform.html | `.bar` top = 0 at `.scroller.scrollTop = 120` | NOT STARTED | — |
| grid-basic | fixtures/css/grid-basic.html | cells at (16,16) (436,16) (856,16) / (16,72) (436,72) (856,72) | NOT STARTED | — |
| grid-span | fixtures/css/grid-span.html | `.wide` (435,16,829×60); cells (16,16) (16,86) (435,86) | NOT STARTED | — |
| transform-nested | fixtures/css/transform-nested.html | `.outer` (40,40,1800×75); `.inner` (70,40,150×75) | NOT STARTED | — |
| transform-rotate-hit | fixtures/css/transform-rotate-hit.html | `elementFromPoint` at tile centre → `.tile` | NOT STARTED | — |

The spike can currently express only pages its tokenizer understands (tags +
`class`); it renders equivalents of the transform/overlay fixtures via
`-- transform` / `-- overlay` page constants.

## 6. MILESTONES

**M0 — static page spike.** HTML+CSS → winit window via the stack; record cold
start and RSS. Status: pipeline works headlessly (parse → Taffy → cosmic-text →
tiny-skia), numbers recorded. Remaining: html5ever swap (1 commit), Stylo swap
(2–3), Vello swap (2–3), then window host (2).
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

### fixed (`position: fixed`) — attempted, reverted
- Tried in `native/crates/dom-spike/src/main.rs`: added a `fixed: bool` to
  `Rule`, an `.overlay` rule, a `|fixed` suffix in node context, and a paint
  branch pinning `x = 800 - w - 16`, `y = 600 - h - 16`. Reverted (see
  `f14623d`); the partial patch is not in history as code.
- **Why it failed:** the flag was only applied to *text leaves*. The overlay is a
  `<div>` with a text child, so it is a **view** node; `render()` reads labels and
  offsets from the node context, and view nodes were built with
  `new_with_children`, which carries no context. Output showed the overlay's
  text at (40,69), not pinned.
- **Exact next approach:** in `build()` (main.rs, ~line 197) thread
  `fixed: &mut HashSet<NodeId>` through every recursive call; after creating any
  node (leaf *and* view) insert its `NodeId` when `rule.fixed`. In `boxes()`
  (main.rs) take the set and, for a member, set
  `x = 800.0 - size.width - 16.0`, `y = 600.0 - size.height - 16.0` (viewport
  800×600), skipping parent offset accumulation for that node but still
  accumulating for its children relative to the pinned rect. Add `-- overlay`
  page support (the constant `OVERLAY_PAGE` was written then reverted; recreate
  it with `<div class="content">content</div><div class="overlay">fixed</div>`).
  Chrome expects right 16 / bottom 16; the JSON then yields the same insets.
  Test: a Rust unit test asserting the pinned rect equals
  `(800 - w - 16, 600 - h - 16, w, h)`.

### sticky — not started
No window needed: add a headless scroll input (CLI flag, e.g. `-- scroll 120`,
or a `--scroll-top` field), record each scroll container's offset in the box
tree, and run a per-scroll pass that clamps each `position: sticky` box's offset
between its containing block and the scrollport. Chrome capture: extend
`scripts/e2e/css-fixtures.mjs`, which already sets `.scroller.scrollTop = 120`
(resp. `window.scrollTo(0, 200)`) before measuring `barTop` — it reports `0` for
both sticky fixtures today.

### grid — not started
`taffy 0.5.2` and `grid 0.14.0` are in the local cargo cache
(`~/.cargo/registry/cache/index.crates.io-*/`). Taffy's grid support is behind
its `grid` feature (UNVERIFIED which feature name/version pairing 0.5.2 needs —
the earlier failure message was `failed to download grid v0.15.0`, i.e. taffy
0.5.2's default features ask for grid 0.15, which is **not** cached).
Fallback if 0.15 cannot be fetched: enable taffy with
`default-features = false` and look for a grid feature that accepts 0.14, or
hand-write a fixed/fr/span track sizer behind a trait and match the fixtures'
numbers.

### transform-rotate-hit — not started
Needs a hit-test entry point in the spike (it has none): inverse-transform the
point through the box's matrix, then box-test; expose as a function
`hit_test(tree, x, y) -> Option<NodeId>` with a test asserting the rotated
centre returns the tile node.

## 8. DEPENDENCIES AND ENVIRONMENT

Cached (`~/.cargo/registry/cache/index.crates.io-1949cf8c6b5b557f/`):
`html5ever-0.39.0.crate`, `taffy-0.5.2.crate`, `cosmic-text-0.12.1.crate`,
`tiny-skia-0.11.4.crate`, `grid-0.14.0.crate`.
Not cached: **stylo**, **vello** (and any Servo crates), `grid-0.15.0`.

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
- Taffy rounds measured widths down; shape text at `width + 2` or the last glyph
  wraps invisibly (`e9863c0`).
- `class="a b"` must match any token, and the **last** matching token wins;
  clippy rejects `filter().next_back()` — use `rfind` (`9c3fbcb`).
- Node contexts are plain `String`s; prefixes (`tag:`, `text:`) must be stripped
  before painting or labels render as `text:Tardis`.
- `cargo clippy` run from the repo root fails with `could not find Cargo.toml` —
  always `cd native` first.
- Chrome oracle: it scrolls before measuring (`window 200` / `.scroller 120`);
  fixtures must keep those class names (`.bar`, `.scroller`, `.overlay`, `.cell`,
  `.moved`, `.tile`) or the report shows `null`.
- Playwright is not a project dependency; it is loaded from the global npm root
  (`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`).
- Shell `cd` persists between commands in this harness: prefer absolute paths.

## 11. FIRST 3 ACTIONS FOR THE NEXT AGENT

1. Run `cd native && cargo test -q --offline --workspace` and confirm `ok`; then
   `cargo run -q --offline -p dom-spike -- transform` and confirm the second box
   prints `x:100, y:150` (the one fixture at parity).
2. Open `native/crates/dom-spike/src/main.rs`: `build()` (~line 197), `boxes()`,
   `render()`, and the node-context construction inside `build()`.
3. Implement `fixed` per §7, add the `OVERLAY_PAGE` constant and the Rust test
   asserting the pinned rect `(800 - w - 16, 600 - h - 16)`; commit `feat: pin
   position fixed boxes to the viewport`.
