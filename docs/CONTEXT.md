# CONTEXT — self-contained handoff

> Current session state: read the **Current session — 2026-12-06** section in
> [`docs/HANDOFF.md`](HANDOFF.md) first. It has the latest tests, benchmarks,
> editor state, open HiDPI bug and next command.

## 1. PROJECT IN 5 LINES

`tardis` is a **desktop runtime**: a Rust window that renders HTML/CSS natively,
with React planned on top and **no webview**. Target stack: html5ever → Stylo →
Taffy → Parley → Vello, with Node + napi-rs for the JavaScript host. Milestone
**M0 is complete on the Vello CPU path**, the GPU headless path works, the
napi-rs host plus `@tardis/react` run in a native `NativeWindow` with controlled
input, and `bin/tardis.mjs` opens a React app (TSX via Vite). A local
`create-tardis-desktop` scaffold and `tardis-pack` produce a relocatable
10.9 MB tarball and a 10.9 MB AppImage that run on system Node. The TSX
framework is frozen in `archive/`.

## 2. ARCHITECTURE

### Target stack and why

| Stage | Target crate | Why |
|---|---|---|
| Parse | `html5ever` | The HTML5 parser browsers use |
| Cascade | `Stylo` (Servo) | Real CSS parsing, selectors, specificity, inheritance |
| Layout | `Taffy` | Flex + grid |
| Text | `Parley` | Rich shaping and line breaking |
| Paint | `Vello` | GPU 2D via wgpu; CPU backend works today |
| Window | `winit` + `softbuffer` | Native window, no webview |
| Host | Node + napi-rs | npm ecosystem; QuickJS stays a sandboxed mode later |

### Three fixed decisions (from docs/PIVOT.md)

1. **JS runs in Node via napi-rs**, not QuickJS — the npm ecosystem is the moat.
2. **The reconciler targets DOM nodes** (`div`, `span`, `input`, `img`), not
   custom primitives — keeps React libraries, CSS and Tailwind usable.
3. **CSS support is a published table** — v1: display block/flex, box model,
   borders/radius, backgrounds, typography, media queries, `:hover/:focus`,
   custom properties. Out of v1: 3D transforms, `perspective`, shadows.

### Two renderers in the repo

| Crate | Role |
|---|---|
| **`native/crates/blitz-spike`** | **Primary M0 + napi host.** Blitz DOM owns html5ever + Stylo + Taffy + Parley; `blitz-paint` emits anyrender commands; `anyrender_vello_cpu` paints; winit presents. `src/lib.rs` also exposes `renderHtml` / `renderHtmlGpu` through napi-rs. It renders the real `fixtures/css/*.html` files, including their `<style>` blocks. |
| `native/crates/dom-spike` | Hand-built reference: its own html5ever TreeSink, tag/class rule table, Taffy 0.5, cosmic-free Parley text, tiny-skia paint, affine transforms and the original 8/8 Chrome comparator. Kept as a minimal second implementation. |

The host is a napi-rs addon (`node/tardis.node`): `renderHtml` returns a PNG,
and `NativeDocument` exposes `createElement`, `setAttribute`, `setText`,
`appendChild` and `renderPng`. `packages/react` is **@tardis/react**, a React 19
reconciler over those DOM ops; it renders, commits updates, and dispatches
programmatic clicks through `root.dispatchClick(x, y)`. Real pointer moves,
keyboard modifiers, selection, clipboard and winit IME events are wired in the
native window.

### Data flow through `blitz-spike`

```
fixtures/css/<name>.html
  → HtmlDocument::from_html (html5ever + Stylo; bundled font context)
  → resolve() (style + Taffy layout + Parley inline layout)
  → apply_scroll / apply_sticky (the missing Blitz sticky pass)
  → blitz_paint::paint_scene → anyrender_vello_cpu::VelloCpuScenePainter (CPU)
                            or anyrender_vello::VelloImageRenderer (GPU, headless)
  → vello_cpu::Pixmap / wgpu texture readback → tiny-skia Pixmap (PNG)
  → softbuffer (CPU window) or VelloWindowRenderer (GPU window; needs DRI3)
  → JSON client rects for the element classes

Native interactive path:
  BlitzApplication + VelloCpuWindowRenderer → winit events → Blitz DOM
  (pointer/key/focus/scroll/IME; no React bridge yet)

Node path:
  require('./node/tardis.node').renderHtml(html, w, h) → PNG Buffer
  NativeDocument: createElement/setAttribute/setText/appendChild/renderPng
  @tardis/react: React 19 reconciler → these DOM ops (render + updates)
  root.dispatchClick(x, y): Blitz hit test → React onClick (bubbles)

Native React window:
  new NativeWindow(w,h) → dedicated winit thread + BaseDocument
  Node DOM commands → command channel → document/window
  click/input events ← pollEvent() ← winit thread
  renderPng() → capture command → PNG
  keyboard → Blitz key/IME events → input value → React onChange
```

React updates are flushed synchronously inside `createRoot.render`
(`updateContainerSync` + `flushSyncWork`); `renderPng()` then resolves style and
layout before encoding.

`get_client_bounding_rect` gives absolutely positioned layout boxes (fixed
overlays included). The 2D transforms are applied by the painter, not by the
rect API; pixel tests cover those.

### Key invariants

- **Bundled fonts only.** `CollectionOptions { system_fonts: false }`, register
  Liberation Sans + Mono regular/bold, map `sans-serif` and `monospace`.
- **Taffy 0.16.0 is pinned exactly** in `blitz-spike`. Taffy 0.16.1 added
  `float`/`clear` behind `float_layout`, which `stylo_taffy 0.3-beta` does not
  initialise; enabling default features breaks the build.
- **Parley is 0.13** in both crates; `icu_segmenter` 2.3 and 2.4 conflict, so
  `dom-spike` was aligned to 0.13.
- **Sticky is patched.** Blitz has `Position::Sticky` in its style mapping but no
  scroll pass. `apply_sticky` clamps each sticky box's top inset and shifts both
  layout copies before paint. The fixture scrollports start at 0.
- **Viewport is 1280×800** for every fixture; Chrome is ground truth.

## 3. REPO MAP

```
native/crates/blitz-spike/   primary M0 + napi host
  src/lib.rs                 shared renderer + renderHtml/renderHtmlGpu
  src/main.rs                fixture CLI, windows, tests
node/                        generated tardis.node + Node/React/window tests
packages/react/              @tardis/react reconciler + mount()
bin/tardis.mjs               desktop runner: node app.tsx, --dev via Vite
examples/native-react/       first React desktop example (mjs + tsx)
native/crates/dom-spike/     hand-built reference + original comparator
native/assets/               bundled Liberation Sans + Mono regular/bold
fixtures/css/                8 real acceptance fixtures + interactive form
scripts/e2e/css-fixtures.mjs Chrome oracle (PNG + report.json)
scripts/e2e/spike-fixtures.mjs reference spike vs Chrome facts (8/8)
docs/                        PIVOT, CONTEXT, HANDOFF, DECISIONS, TODO
archive/                     frozen TSX framework — graveyard, not built
package.json                 render/test/fixture commands; no dependencies
.github/workflows/desktop.yml cargo test/clippy/release build
```

## 4. HOW TO RUN

Toolchain verified: `rustc 1.96.0`, `cargo 1.96.0`, `node v22.23.1`,
`Google Chrome 155.0.8059.84`. Playwright is global
(`$(npm root -g)/omniroute/node_modules/playwright/index.mjs`); the repo has no
npm dependencies.

```sh
# primary: real HTML + CSS -> PNG/JSON
cd native && cargo run -q -p blitz-spike -- grid-basic
cd native && cargo run -q -p blitz-spike -- all

# primary: real window
cd native && cargo run -q -p blitz-spike -- --window grid-basic

# native interactive HTML (real pointer/keyboard/focus via Blitz shell)
cd native && cargo run -q -p blitz-spike -- --interactive interactive

# desktop runner (Linux, needs DISPLAY)
node bin/tardis.mjs examples/native-react/app.mjs
node bin/tardis.mjs examples/native-react/app.tsx --dev
# screenshot without a long-lived window:
node bin/tardis.mjs examples/native-react/app.mjs --screenshot /tmp/app.png --frames 5

# reference: hand-written pipeline, 8/8 Chrome comparator
cd native && cargo run -q -p dom-spike -- all
node scripts/e2e/spike-fixtures.mjs

# gates
cd native && cargo test -q --workspace        # 10 blitz + 11 reference
cd native && cargo clippy -q --workspace --all-targets -- -D warnings
npm run build:node && npm run test:node       # 3 addon + 4 React tests
# Native React window (Linux, needs DISPLAY/Xvfb)
node --test node/test/window.test.mjs
npm run bench:render -- 1000                  # 1k-row paint/update/RSS baseline
```

Measured in release, full-stack CPU fixture render (`blitz-spike grid-basic`):
**0.01 s wall, 31.2 MB peak RSS**, 17 MB binary. The reference spike is
0.01 s / 19.5 MB. The GPU image path is **0.59 s / 136 MB** with software Vulkan
(llvmpipe); that is above the 60 MB gate and must be re-measured on a real GPU.
The React 1k-row benchmark: **8.21 ms scroll (122 fps)**, **47.03 ms full
React update**, **131.9 MB RSS** (`docs/BENCH-RENDER.md`). Desktop comparison on
the same 1k-row React app: unpacked Tardis **369 ms / 121.7 MB RSS** (89.3 MB
PSS, 10.9 MB tarball), AppImage **460 ms / 120.2 MB** (90.1 MB PSS, 10.9 MB),
Tauri **516 ms / 334.7 MB RSS** (212.6 MB PSS, 11.1 MB binary), Electron
**450 ms / 497.0 MB RSS** (225.0 MB PSS, 275 MB runtime); see
`docs/BENCH-DESKTOP.md`. Typing latency: **6.99 ms Tardis vs 4.72 ms Electron**; a Dioxus Native port on
the same renderer is **4.2–5.5 ms / 35.7 MB** vs Tardis **6.99 ms / ~102 MB**
(`docs/BENCH-TYPING.md`). Scroll meets the 60 fps gate; full updates and RSS do
not yet. **Node alone is 51 MB**, so the 60 MB gate is impossible with the Node
host; this needs a product decision.

Headless window proof (Wayland session needs Xvfb + forced X11):

```sh
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q -p blitz-spike -- --window grid-basic
```

## 5. FIXTURES AND THE ORACLE

Chrome is ground truth. `node scripts/e2e/css-fixtures.mjs` writes
`/tmp/fixtures/<name>.png` and `report.json` at 1280×800. Parity = every rect
within **0.5 px**; the reference comparator prints 8/8.

`blitz-spike` renders the actual files and has ten tests:

| Fixture | Assertion |
|---|---|
| grid-basic | cells at (16,16)(436,16)(856,16)/(16,72)(436,72)(856,72) |
| grid-span | `.wide` (435,16,829×60) |
| fixed-overlay | right 16, bottom 16; dark pixel at the bottom-right |
| sticky-top | `.bar` top 0 after viewport scroll 200 |
| sticky-in-transform | `.bar` top 0 after scroller scroll 120 |
| transform-translate | moved box painted at (100,150) |
| transform-nested | scaled inner box painted at (70,40) |
| transform-rotate-hit | rotated tile centre painted purple |
| resize | 800×600 viewport relayouts grid cells to x = 16/276/536 |

The `dom-spike` tests additionally cover the rotated hit test and the original
strict rect comparator.

## 6. MILESTONES

**M0 — static page spike.** **Done on the CPU path and headless GPU path.** Real
HTML/CSS through html5ever + Stylo + Taffy + Parley, Vello CPU paint and Vello
GPU headless render, winit window; eight fixtures. Remaining M0 polish: a Vello
GPU **window surface** — Xvfb has no DRI3 for presentation.
**M1 — interactive DOM.** React runs in a native `NativeWindow`; clicks update
state and a controlled `<input>` accepts typed text, caret and input events.
Remaining: 1k performance and real-IME host testing. **Risk:** 1k-row scroll is
8.21 ms (pass), but a full React update is 47.03 ms and RSS is 131.9 MB (fail
the 60 MB gate).
**M2 — app shell.** `bin/tardis.mjs` (`npm run desktop`) imports a `.mjs` React
app; `--dev` serves TSX through Vite and re-renders on change. It mounts in
`NativeWindow`, polls events and captures smoke PNGs. `create-tardis-desktop`
writes a project, and `tardis-pack` bundles it with the runtime into a
relocatable directory + tarball (system Node 20+), and an AppImage wraps that
directory in a 10.9 MB portable file. Scaffold → install → screenshot measured
**5.8 s** locally, under the 60 s acceptance gate. Remaining: publish the
package and measure a true cold boot. The Fedora RPM is done (8.3 MB).
**M3 — compatibility.** Forms, focus, a11y from the DOM, CSS table published.
Not started.
**M4 — benchmark vs Electron and Tauri** on one identical app; publish RSS,
cold start, installer size, losses included. The five-row comparison and the
Tardis AppImage are done (packaged 369 ms / 10.9 MB, AppImage 460 ms / 10.9 MB,
Tauri 516 ms / 11.1 MB, Electron 450 ms / 275 MB); true cold boot remains.

**Stop rule:** if M1 misses 60 fps on the 1k list or RSS exceeds 60 MB, drop the
HTML/CSS claim for v1.

## 7. IN-FLIGHT WORK

### done
- Native React window: `NativeWindow` with a winit thread, Node DOM commands,
  polled click/input events and `renderPng` capture; 1 window test.
- Desktop runner: `bin/tardis.mjs` imports a React `.mjs` or TSX via Vite
  (`--dev`), mounts it with `mount()`, polls events and supports
  `--screenshot`/`--frames`; 2 smoke tests.
- Scaffold + pack: `create-tardis-desktop` writes a TSX project;
  `tardis-pack` builds `dist/` + `dist.tar.gz` (10.9 MB) and an AppImage
  (10.9 MB) that run with Node and OpenSSL 3.
- M5 started: `examples/dashboard` renders a dark sidebar, grid cards, a
  filterable table, pills and an activity feed; capture in `docs/screenshots/`.
- M5 editor: `examples/editor` reads a real workspace with Node `fs`, opens
  files in tabs, renders syntax-colored code, edits in a textarea and saves
  back to disk. The Explorer toolbar creates files/folders, renames and deletes
  with inline forms; empty directories stay visible. Selection and clipboard
  work; real-IME verification and more examples remain. Generic typing is
  6.99 ms vs 4.72 ms on Electron; the shared editor is 9.50 vs 6.68 ms.
- M5 docs site: `examples/docs` renders the project docs with grouped nav,
  filtering, code blocks, tables, an on-this-page column and prev/next.
- M5 landing page: `examples/landing` renders the pitch with a native-window
  mockup, benchmark bars, code sample, example cards and footer (1280×2350).
- M5 terminal: `examples/terminal` is a simulated shell with tabs,
  ANSI-style spans, command input, history lines and a light/dark theme.
- M5 file manager: `examples/file-manager` reads a real sample tree with
  breadcrumbs, list/grid views, search, selection and a details pane.
- M5 chat: `examples/chat` has conversation switching, unread state, message
  bubbles and a local composer.
- M5 gallery: `examples/gallery` loads the real project screenshots through a
  local `file://` NetProvider, with filters and a lightbox.
- Forms: input and textarea placeholders paint through a clipped Parley
  overlay while the editor is empty.
- Compiled task app: `examples/compiled-tasks` exercises components, children,
  effects, state arrays, `.map`, spread, filter and conditional text; capture in
  `docs/screenshots/compiled-tasks.png`. `tardis pack` produces a 9.5 MB tarball.
- Network images: `file://`, `data:` and HTTP(S) URLs load through one
  `NetProvider`; HTTP(S) runs on a worker thread and the winit shell requests a
  redraw when bytes arrive. HTTPS needs system OpenSSL 3.
- Dioxus Native benchmark: a Rust port of the same 1k-row page on Blitz + Vello
  CPU uses **48 MB RSS** and **4.2–5.5 ms typing**, versus Tardis **121.7 MB** and
  **6.99 ms**. See `docs/BENCH-DIOXUS.md`.
- Compiler prototype (Track 3C): `compiler/` lowers a React TSX subset to Rust
  and builds against `tardis-runtime`. No Node at runtime. The 1k page uses
  **42.5 MB RSS**, typing **4.81 ms**, **29.9 ms** ready and **8.93 ms**
  click-to-paint on the 1k list; the binary is **23 MB**. Keyed `.map` rows keep
  DOM identity across reorders, and keyed rows/conditional branches can own
  `useState` and `useEffect` with cleanup. See
  `docs/COMPILER.md` and `docs/BENCH-COMPILER.md`.
- Native interactive HTML window (`--interactive`): `blitz-shell` + Vello CPU.
- Full-stack Blitz renderer: real fixtures, Stylo cascade, Taffy 0.16 layout,
  Parley 0.13 text, Vello CPU paint, winit window.
- Sticky patch (`apply_sticky`) and scroll wiring for both sticky fixtures.
- Reference hand-built pipeline remains green at 8/8.
- Framework archived; CI is desktop-only.

### next
- **IME/selection**: modifiers, Shift+arrows, Ctrl+A/C/V and pointer
  down/move/up are wired. Synthetic preedit/commit is tested; a real IBus/XIM
  engine is blocked by the headless private-DBus session and still needs a host.
- **Images**: `file://`, `data:` and HTTP(S) PNG/SVG loading is wired. HTTPS
  goes through native-tls and needs system OpenSSL 3.
- **Vello GPU window surface**: the headless `--gpu-image` path works; winit
  presentation needs DRI3 on this host. Keep the CPU window as fallback.
- **M1 performance**: 1k-row scroll passes at 122 fps; full update/RSS do not.
  Decide the revised RSS gate (Node alone is 51 MB).
- **M2**: scaffold, tarball, AppImage and RPM work locally; publish
  `create-tardis-desktop`. Acceptance:
  `npx create-tardis-desktop` → dev window < 60 s.
- **M3**: focus edge cases, AccessKit over the DOM, published CSS table;
  placeholders, file/data/network images are done.
- **Host cost**: Dioxus Native proves the renderer is not the bottleneck. The
  compiled TSX path is the chosen answer: extend the compiler to effects in
  keyed rows and fine-grained updates. A Dioxus Desktop/WebKit variant is still
  open.
- **M4**: five-row comparison, AppImage and RPM done; true cold boot remains.
- **M5**: dashboard, editor, docs site and landing page built with Tardis;
  real-IME verification and more apps remain.

## 8. DEPENDENCIES AND ENVIRONMENT

Primary stack: `blitz-dom`, `blitz-html`, `blitz-paint`, `blitz-traits`
0.3.0-beta.6; `anyrender_vello_cpu` 0.19.0; `vello_cpu` 0.4; `taffy` **0.16.0**
pinned without default features; `parley` **0.13**; `winit` 0.29;
`softbuffer` 0.4; `napi`/`napi-derive` 3 for the addon. JS: `react` 19.3,
`react-reconciler` 0.34, `vite` 8.4. The reference crate uses `taffy` 0.5,
`parley` 0.13, `swash` 0.1, `tiny-skia` 0.11.

Crates.io is reachable in this session (a test `cargo fetch` succeeded). The
Vello GPU backend (`anyrender_vello`, wgpu) is not a dependency yet. On a
networked host:

```sh
cd native && cargo fetch
# optional, for later offline builds:
cd native && cargo vendor vendor
```

Display: the session compositor is Wayland; X11 capture needs an Xvfb and
`WINIT_UNIX_BACKEND=x11` (§4). Vello CPU needs no GPU adapter.

## 9. CONVENTIONS

- Git: one-line messages `feat:` / `fix:` / `refactor:` / `test:` / `chore:` /
  `docs:`; no body, no Co-Authored-By, no attribution; never squash/rebase/force
  push; commit after every working change; `git status` clean at every stop.
- Every commit must pass: `cargo test --workspace`,
  `cargo clippy --workspace --all-targets -- -D warnings`, and
  `node scripts/e2e/spike-fixtures.mjs` when the reference changes.
- Rust: 2021 edition, `-D warnings`, no `unwrap()` in library paths (the spikes
  use it at the top level only), comments explain *why*.
- Docs live in `docs/`; `docs/DECISIONS.md` is append-only numbered;
  update `docs/HANDOFF.md` at the end of every session.
- `archive/` is a graveyard: no features, no fixes, no dependencies on it.

## 10. KNOWN TRAPS

- Blitz has no sticky scroll pass. `apply_sticky` shifts both `unrounded_layout`
  and `final_layout`; do not re-resolve afterwards or the shift is lost.
- Taffy must stay **=0.16.0 without default features** for `blitz-spike`;
  0.16.1 + default features add `float`/`clear` fields that break
  `stylo_taffy 0.3-beta`.
- Parley must stay **0.13** across the workspace; mixing 0.13 and 0.14 collides
  on `icu_segmenter` 2.3 vs 2.4.
- `get_client_bounding_rect` does not apply CSS transforms; use pixel samples
  (the tests do) for translate/scale/rotate positions.
- Fixed boxes are already positioned correctly by Blitz; sticky is the only
  position mode with a manual pass.
- The full-stack binary is 17 MB and 31.2 MB RSS on CPU; the reference is
  19.5 MB. Both are under the 60 MB gate. GPU headless is 136 MB with llvmpipe,
  so the GPU path must be measured on real hardware before it replaces CPU.
- Xvfb has no DRI3; `VelloWindowRenderer` can initialize but presents black.
  `--gpu-image` verifies the GPU renderer without a surface.
- The React bridge runs winit on a dedicated thread. Linux uses
  `EventLoopBuilderExtX11::any_thread(true)`; macOS/Windows require the main
  thread and will need a different host. winit also allows one event loop per
  process, so do not create two `NativeWindow`s in one process.
- Mixing a hand-built DOM and React in the same `NativeWindow` hits a Blitz paint
  assertion; the bridge is for React documents, and `NativeDocument` covers the
  hand-built path.
- `cargo clippy` from the repo root fails with `could not find Cargo.toml` —
  always `cd native` or pass `--manifest-path`.
- Chrome oracle: keep `.bar`, `.scroller`, `.overlay`, `.cell`, `.moved`, `.tile`
  class names or the report has `null`.
- Playwright is not a project dependency; load it from the global npm root.
- Shell `cd` persists between commands in this harness: prefer absolute paths.

## 11. FIRST 3 ACTIONS FOR THE NEXT AGENT

1. Run `cd native && cargo test -q --workspace` and
   `cargo run -q -p blitz-spike -- all`; the tests must pass and the PNGs should
   look like Chrome.
2. Read docs/HANDOFF.md. The next M0 polish is the **Vello GPU** window path;
   the CPU path is the fallback.
3. If GPU is unavailable, verify IME composition and pointer drag selection on
   a real window manager. Do not touch `archive/`.
