# Recon — v2 TSX native rewrite

Date: 2026-11-26

## Baseline

- 756 tests pass (`vitest run`), `tsc --noEmit` clean, tree committed at `cae3fc8`.
- npm package: `@devansharora18/tardis-ts@0.0.15`, ESM-first, Rollup build, Commander CLI,
  Vitest + jsdom, Node 22.
- Rust 1.96, gcc, pkg-config, Xvfb, Mesa lavapipe (`lvp_icd`) available.
- Fonts available: Liberation Sans (regular + bold), DejaVu, Montserrat.

## What exists

| Path | Role |
|---|---|
| `src/lexer`, `src/parser` | `.tardis` blueprint lexer and parser |
| `src/compiler` | `.tardis` → DOM JS codegen |
| `src/runtime` | Proxy state, signals, DOM render, 12 optional modules |
| `src/ssr` | mini-DOM string renderer + verified-remount hydration |
| `src/testing` | jsdom mount helpers |
| `src/cli` | init/build/dev/preview/compile/check/doctor/prerender |
| `test` | 34 files, 756 tests |
| `examples` | 19 `.tardis` demo sites |
| `tardis-ts-site` | 25-page `.tardis` docs site |
| `vscode-extension` | `.tardis` grammar, 22 snippets |
| `bench` | VDOM comparison harness |

## What the task touches

The directive is a breaking v2: **TSX only**, native renderer, no `.tardis`
surface, no concern for existing users. That replaces the entire surface and
rendering stack, not an additive feature:

- New: TypeScript JSX compiler, scene runtime, Rust core (layout/text/raster/JS
  host), native CLI, native example.
- Reused: signals implementation, fs/error CLI helpers, npm/Rollup/Vitest
  infrastructure.
- Removed: lexer, parser, blueprint compiler, web runtime, SSR, testing helpers,
  v1 demos, v1 docs site, `.tardis` VSCode grammar.

## Risks

1. **QuickJS embedding** (`rquickjs`) needs a C toolchain and adds build time.
   Mitigation: add it only after the Rust core runs headless; keep the host
   boundary to two functions.
2. **Crate API drift** (taffy, cosmic-text, softbuffer, winit). Mitigation: pin
   versions, verify signatures from the fetched crate sources before coding.
3. **Layout correctness** for flex + text wrapping. Mitigation: scene-dump JSON
   with computed rects asserted in tests, plus PNG output for visual proof.
4. **Protocol v0 as JSON** costs throughput. Accepted for the vertical slice; the
   op set is stable so v1 binary encoding is a drop-in.
5. **Removing v1** is destructive. Git history preserves it; the rewrite is
   explicit in ADR 0003.

## Environment commands

- JS: `npm test`, `npm run typecheck`, `npm run build`
- Rust: `cargo test --manifest-path native/Cargo.toml`
- Native smoke: `cargo run -p tardis-ts-native -- --headless ...`

## Cross-platform correction (2026-11-26)

Targets are **Linux, macOS, Windows, and web**. Mobile is explicitly deferred.

Current state at the start of this pass:

- The native core (winit, softbuffer, taffy, cosmic-text, tiny-skia, QuickJS) is
  cross-platform code, but only Linux/X11 has been run here. macOS and Windows
  compile paths are unverified.
- There is no web target. The scene runtime emits patches to `__tardis_ts_flush`;
  only the QuickJS host consumes them.
- CLI/build scripts contain Unix-only commands (`rm -rf`, `chmod`), and the
  native end-to-end test assumes a binary name without `.exe`.
- No CI matrix exists.

## Web approach

A DOM adapter consumes the same scene patch stream:

- view/text/image/scroll → `<div>`/`<img>` with CSS flex properties,
- fragments → `display: contents`,
- pointer events delegated from the container to `dispatchEvent`,
- the generated HTML shell provides `#app` and dark page defaults.

The same TSX entry works on native and web by importing the web module for its
side effect; in QuickJS `typeof document === 'undefined'`, so it is a no-op.

## Risks

1. **Layout parity.** Native uses taffy; web uses CSS flex. Box sizing, line
   heights, and font metrics can differ. Mitigation: `box-sizing: border-box`,
   explicit line heights on block text, jsdom assertions on structure/styles.
2. **DOM event mapping.** Native hit-tests; web uses `closest('[data-tardis-ts]')`.
   Mitigation: the runtime already bubbles to the nearest clickable ancestor.
3. **CI platform coverage.** macOS/Windows GUI cannot be exercised here.
   Mitigation: compile and test in a CI matrix; log GUI smoke commands in TODO.
4. **Bundle divergence.** Two targets could drift. Mitigation: one compiler,
   one runtime, one patch protocol; only the host differs.

## Performance/production run (2026-11-27)

Machine: AMD Ryzen AI 7 350, 16 threads, 30 GB RAM, Mesa (lavapipe), Chrome,
webkit2gtk-4.1. No wasm32 target, no `dx`, no `wasm-bindgen`, no Playwright.

Baseline: 60 JS tests / 8 Rust tests pass; no performance harness exists.

Confirmed v0 costs from code:

1. `apply_patch` clones the whole scene on every patch (O(n) per update).
2. `layout_scene` rebuilds a fresh taffy tree and remeasures text on every
   layout.
3. `paint.rs` allocates a `Pixmap` per glyph and blits it.
4. Paint walks the full tree with no viewport culling.
5. JSON patch per frame; QuickJS + layout + raster on the UI thread.

Dioxus status here: 0.6.3 stable / 0.8.0-alpha.3 latest. Desktop is buildable
with the installed webkit2gtk-4.1. Web needs wasm32 + wasm-bindgen/dx, which are
not installed. No fair head-to-head has been run; do not claim one.

## Production input/a11y pass (2026-11-27)

Current state:

- Keyboard/focus exists: pointer down focuses the deepest node, key events
  bubble, Enter/Space activates clickables, `focusNode` is public.
- No text editing, selection, caret, clipboard, or IME.
- The web host renders every view/text node as `<div>`; intrinsic tags such as
  `button`, `h1`, and `p` lose their semantics. There are no `role`/`aria-*`
  attributes.
- The scene protocol carries kind/style/text but no tag or accessibility props.
- Native accessibility (accesskit) is not wired.
- Forms have no primitives.

This pass starts at the top of the production list: semantics, ARIA, focus/blur,
a controlled single-line TextField, and clipboard. IME, selection, multiline,
and native accesskit are explicitly out of this slice.

## Pivot M0 fixture recon (2026-12-06)

- `taffy 0.5.2` resolves `grid 0.14.0` with its default features, so grid is
  available offline; the earlier `grid 0.15.0` note was wrong for this lockfile.
- `html5ever 0.39.0`, `markup5ever 0.39.0`, `tendril 0.5.1`, `cssparser 0.37.0`
  and `selectors 0.38.0` are cached. `markup5ever_rcdom` is not, so a real parser
  swap needs a small `TreeSink`; Stylo and Vello are still absent.
- Chrome facts for all eight fixtures are recorded in `/tmp/fixtures/report.json`.
  Grid facts assume the 1280x800 viewport; the spike still hardcodes 800x600.
- The spike collapses an element with text and no element children into a text
  leaf. That loses class padding and width, so grid cells and sticky bars need a
  view node with a text child.
- Transforms currently carry only `dx/dy`. Nested scale needs an affine stack;
  rotate hit testing needs the inverse of that stack.

## React-style authoring recon (2026-12-07)

- The compiler already accepts real JSX; every committed example uses raw
  `jsx()` / `dynamic()` calls because they were pre-transformed and are imported
  directly by Vitest.
- `bundleApp` and the CLI do compile JSX, so examples can return to TSX source
  without changing the bundle path.
- Dynamic children are `dynamic(() => expr)`; unwrapping getter functions in
  `reconcileDynamic`, text bindings, styles, image sources and a11y values makes
  `{count}` work alongside `{count()}`.
- The native QuickJS failure on the first React-shaped starter was a function
  child: `statusLeft={<span/>}` was wrapped as a prop getter and the shell did
  not call it. JSX-valued props are now static by compiler rule (ADR 0006).
- Vitest's temp-module harness resolves a separately compiled module; direct
  binding tests stay in `test/scene/runtime.test.ts`, while full JSX behavior is
  covered by the web bundle tests in `test/examples/apps-web.test.ts`.

## React reference parity loop (2026-12-07)

### Branch state

- `main` was fast-forwarded from `tsx-framework` at `0b29612`; the restored TSX
  framework and the archived desktop runtime now live on `main`.
- Baseline on `main`: 248 Vitest tests, 21 Rust core tests, `typecheck`,
  `typecheck:apps`, and `build` clean.

### What the loop touches

| Path | Role |
|---|---|
| `examples/react-todo-reference` | Real React 18 + ReactDOM oracle, same 800×600 monochrome todo |
| `examples/react-todo` | Tardis port that must match the oracle |
| `examples/shared/terminal.tsx` | Tardis shell tokens and controls |
| `scripts/build-react-todo.mjs` | esbuild bundle for the oracle |
| `scripts/parity-todo.py` | Playwright scenario, geometry/text/state/screenshot comparison |
| `src/web`, `src/scene`, `native/crates/core` | Framework fixes found by the diff |

### Risks

1. Browser CSS flex and Tardis web CSS flex should agree; Tardis native taffy is
   a second implementation. The harness compares React DOM against Tardis web
   for exactness and reports native separately.
2. Font metrics differ if the browser substitutes a family. Both sides request
   Liberation Sans; Tardis bundles it for native.
3. Text fields use a real `<input>` in React and a scene node + hidden IME
   textarea in Tardis. The scenario types through the focused element, not
   through implementation details.
4. Playwright is available locally (Python, Chromium); CI does not install it,
   so `parity:todo` is a local tool, not part of `npm test`.

## Paint recon (2026-12-08)

Paint was a 435-line office-shell app with the CPU engine and PNG encoder in
two root files. The React oracle and Tardis port now share `lib/engine.ts` and
`lib/png.ts`; the UI is split under `components/` and `pages/paint/main.tsx`.

Risks found and handled:

1. Native images painted above their layout rect. `draw_pixmap` translated the
   pattern but not the destination bounds; fixed with a translated transform.
2. Component scalar props inside dynamic maps arrive as getters. Added
   `lib/read.ts` and unwrapped color/size/toolbar values.
3. `key` on JSX components was rejected by the TypeScript surface. Added
   `JSX.IntrinsicAttributes.key`.
4. Native text nodes expose stretched layout width, not glyph advance. Paint
   parity checks native x/y/height at 3px and leaves width to the web check.

## 2026-12-11 — docs reference audit

Scope: the published docs site against `2.0.0-alpha.1`.

Findings and evidence:

| Claim | Evidence |
|---|---|
| API parameter tables are split from the signature string | `scripts/docs/gen-api.ts` `parameterTable` splits on `,`, producing `T): [(` |
| Interface pages have no members | `gen-api.ts` only writes a signature for non-functions |
| Getter warnings contradict the components | `checkbox.ts:33`, `dialog.ts:44`, `select.ts:57` call `read(props.x, fallback)` |
| Styles are not typed | `src/scene/types.ts:172` `Style = Record<string, unknown>` |
| Recipes use unmapped style keys | `textDecoration` and `borderBottomWidth` are absent from `src/web/style.ts` |
| `read` is not public | `src/scene/index.ts` exports `readClipboard` only |
| Boundary and Router return `SceneNode` | `boundary.ts:47`, `router.ts:232` |

Baseline: `npm run docs:check` passes at `4c6c7d3`; 173 pages, 121 API pages, 15 recipes.

Risks: `gen-api.ts` is the only generator for the API tree, so a rewrite changes 121
files at once. `check-coverage.ts` enforces an `## Example` section on every page, which
pushes the generator toward placeholder examples.
