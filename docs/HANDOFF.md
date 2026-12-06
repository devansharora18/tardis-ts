# Handoff — Tardis TS (TSX framework)

## State

- Active checkout: `~/Documents/GitHub/tardisjs-tsx`
- Branch: `tsx-framework` (commit `fce6081`)
- The retired desktop runtime is in `archive/desktop-runtime/` and tagged
  `desktop-runtime-2026-12-06` in the main repository.
- The main checkout at `~/Documents/GitHub/tardisjs` still has `main` checked
  out and the user-owned `.agents`/`AGENTS.md` edits. Do not discard them.

## What was restored

- `src/` — TSX compiler, scene runtime, web DOM host, SSR, devtools
- `examples/` — 16 TSX apps (sheet, word, slides, editor, forms, …)
- `bin/tardis-ts.ts` — CLI
- `native/crates/{core,js,cli,bench}` — Rust scene core, QuickJS host, native
  binary, benchmarks
- `docs/` — framework API, TSX, packaging, benchmarks, ADRs

## Verification

Run on 2026-12-06 in this checkout:

```sh
npm install
npm run build                 # rollup lib + CLI
npm test                      # pretest generates site/docs/content.generated.ts
npm run typecheck
npm run typecheck:apps
cd native && cargo check --workspace
cd native && cargo test --workspace
cd native && cargo build --release
DISPLAY=:67 node dist/bin/tardis-ts.js screenshot examples/forms/app.tsx -o /tmp/forms.png
```

Results:

- `npm test`: **47 files / 235 tests passed**
- `npm run build`: passed
- `npm run typecheck`: passed
- `npm run typecheck:apps`: passed after adding `site/landing-next` to
  `tsconfig.apps.json` excludes
- `cargo test --workspace`: **25 tests passed** (19 core + 3 js + 3 cli)
- native release build: passed
- screenshot smoke: wrote `/tmp/forms-tsx-home.png` (800×600 forms app)

## Local changes needed for a clean test run

- `vitest.config.ts` excludes `archive/**`; otherwise Vitest discovers the
  archived desktop Node tests.
- `package.json` has `pretest` generating `site/docs/content.generated.ts`;
  without it the docs-nav test cannot resolve the module.
- `tsconfig.apps.json` excludes `site/landing-next`; that Next.js reference has
  its own package and its `next`/React types are not installed at the root.

## Next command

```sh
cd ~/Documents/GitHub/tardisjs-tsx
node dist/bin/tardis-ts.js dev examples/native-counter/app.tsx
# web host:
node dist/bin/tardis-ts.js dev examples/native-counter/app.tsx --target web
```

## Traps

- The native CLI finds the binary at `native/target/release/tardis-ts-native`.
  Build it with `cd native && cargo build --release`.
- `npm test` needs the docs content generated; use `npm test` (pretest) or run
  `npm run site:content` first.
- Do not move `archive/desktop-runtime` back into the root; it is frozen.
- The main worktree still has stale `node_modules`, `native/target` and
  `compiler/target` for the desktop runtime. They are ignored, but if `main` is
  switched to this branch, remove `compiler/target`, `node/` and reinstall
  `node_modules` first.
