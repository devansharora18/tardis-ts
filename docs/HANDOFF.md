# Handoff — Tardis TS (TSX framework)

## State

- Active checkout: `~/Documents/GitHub/tardisjs`
- Branch: `main`, fast-forwarded from `tsx-framework` at `0b29612`.
- The retired desktop runtime is in `archive/desktop-runtime/` and tagged
  `desktop-runtime-2026-12-06`.
- `examples-extra/react-todo-reference` and `examples-extra/react-paint-reference`
  are the React oracles; `examples/react-todo` and `examples/paint` are the ports. Run
  `npm run parity:todo` and `npm run parity:paint` before changing either pair.
- Larger examples use `app.tsx` for `/`, `pages/<name>/main.tsx` for the page,
  `components/` with one component per file, and `lib/` for pure logic.
- Sheet and Word mirror Paint: `pages/{sheet,word}/main.tsx`,
  `components/ribbons/` per tab, and small `lib/` modules with a `store.ts`
  barrel. Word adds `rich.ts`, `html.ts`, `blocks.ts`, `page.ts`, and
  `markdown.ts`; web editing is contenteditable, native uses editable block
  fields with block-level formatting.

## What was restored

- `src/` — TSX compiler, scene runtime, web DOM host, SSR, devtools
- `examples/` — Word, Sheet, Paint, Todo, and `shared/`
- `examples-extra/` — the inactive apps and the React references
- `bin/tardis-ts.ts` — CLI
- `native/crates/{core,js,cli,bench}` — Rust scene core, QuickJS host, native
  binary, benchmarks
- `docs/` — framework API, TSX, packaging, benchmarks, ADRs

## Verification

Run on 2026-12-09 in this checkout:

```sh
npm install
npm run build                 # rollup lib + CLI
npm test                      # pretest generates site/docs/content.generated.ts
npm run typecheck
npm run typecheck:apps
cd native && cargo check --workspace
cd native && cargo test --workspace
cd native && cargo build --release
DISPLAY=:67 node dist/bin/tardis-ts.js screenshot examples/word/app.tsx -o /tmp/word.png
npm run parity:todo
npm run parity:paint
npm run e2e:sheet
npm run e2e:word
node scripts/build-site.mjs
node scripts/e2e/landing.mjs
node scripts/e2e/contrast.mjs site/dist / /how-it-works/ /benchmarks/ /status/ /get-started/ /faq/ /docs/
CONTRAST_THEME=light node scripts/e2e/contrast.mjs site/dist / /how-it-works/ /benchmarks/ /status/ /get-started/ /faq/
```

Results:

- `npm test`: **53 files / 262 tests passed**
- `npm run build`: passed
- `npm run typecheck`: passed
- `npm run typecheck:apps`: passed with `archive/landing-next` excluded
- `cargo test --workspace`: **34 tests passed** (28 core + 3 js + 3 cli)
- native release build: passed
- screenshot smoke: wrote `/tmp/word.png` (Word app)
- `node scripts/build-site.mjs`: landing, docs, and four routes (`/word`,
  `/sheet`, `/paint`, `/todo`)
- `node scripts/e2e/landing.mjs`: **PASS** at 1440, 820 and 390, plus the
  supporting pages and light theme; no horizontal overflow or console errors
- `node scripts/e2e/contrast.mjs site/dist`: **PASS** for `/`, `/docs/`, and the
  supporting pages
- `CONTRAST_THEME=light node scripts/e2e/contrast.mjs ...`: **PASS** for the
  landing and supporting pages
- `npm run docs:check`: **PASS** (121 API exports, 173 pages, 23 complete
  snippets, 15 recipes, links, prose, CLI flags)
- `npm run docs:shots`: **PASS** at 1440, 820 and 390
- `npm run docs:eval`: **10/10** reference tasks
- `npm run site:build`: **PASS**
- `npm run parity:todo`: **PASS** (web Δ ≤ 0.02px, web pixels 0.06%,
  native text ≤ 2px, native pixels 1.94%)
- `npm run parity:paint`: **PASS** (web Δ 0.00px, pixels 0.01%, PNG bytes equal,
  native text position ≤ 3px, native pixels 1.21%)
- `npm run e2e:sheet`: **307/307 checks passed** (15 scenarios, headless
  Chromium, report in `docs/e2e/spreadsheet.md`)
- `npm run e2e:word`: **187/187 checks passed** (12 scenarios, headless
  Chromium, report in `docs/e2e/word.md`)

## Local changes needed for a clean test run

- `vitest.config.ts` excludes `archive/**`; otherwise Vitest discovers the
  archived desktop Node tests.
- `package.json` has `pretest` generating `site/docs/content.generated.ts`;
  without it the docs-nav test cannot resolve the module.
- `tsconfig.apps.json` excludes `archive/landing-next`; that retired Next.js
  reference has its own package and its `next`/React types are not installed at
  the root.

## Next command

```sh
cd ~/Documents/GitHub/tardisjs
node dist/bin/tardis-ts.js dev examples/paint/app.tsx
# web host:
node dist/bin/tardis-ts.js dev examples/paint/app.tsx --target web
# spreadsheet:
node dist/bin/tardis-ts.js dev examples/spreadsheet/app.tsx --target web
# parity and end-to-end oracles:
npm run parity:todo
npm run parity:paint
npm run e2e:sheet
npm run e2e:word
```

## Traps

- The native CLI finds the binary at `native/target/release/tardis-ts-native`.
  Build it with `cd native && cargo build --release`.
- `npm test` needs the docs content generated; use `npm test` (pretest) or run
  `npm run site:content` first.
- Do not move `archive/desktop-runtime` back into the root; it is frozen.
- `main` is the only active branch. `tsx-framework` is at the same commit and
  is kept only as a worktree; do not add commits there.
- Native `draw_pixmap` translates the pattern but not the destination bounds;
  image transforms must include the layout offset. Covered by
  `renders_png_images_at_their_layout_rect`.
- QuickJS PNG encoding is ~930 ms for 760×500 and several seconds at 1080p.
  Paint pushes raw RGBA via `setImagePixels`; native draws it directly and web
  writes it into a `<canvas>` with `ImageData`. Do not drive live painting with
  PNG encodes or previews.
- Native `MouseInput`/`--click` must include `localX/localY` from `hit_point`;
  without them paint starts at the window origin instead of under the cursor.
- Paint is fill-mode via `useViewport()`. Native live resize needs a real WM
  (Xvfb may not deliver `Resized`); starting the window at a size is verified.
- `node_modules` was reinstalled with `npm ci` after the fast-forward. The
  archived desktop `compiler/target` and `node/` directories are gone.
