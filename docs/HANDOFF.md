# Handoff — Tardis TS (TSX framework)

## State

- Active checkout: `~/Documents/GitHub/tardisjs`
- Branch: `main`, fast-forwarded from `tsx-framework` at `0b29612`.
- The retired desktop runtime is in `archive/desktop-runtime/` and tagged
  `desktop-runtime-2026-12-06`.
- `examples/react-todo-reference` is the React oracle; `examples/react-todo` is
  the port. Run `npm run parity:todo` before changing either.

## What was restored

- `src/` — TSX compiler, scene runtime, web DOM host, SSR, devtools
- `examples/` — 17 TSX apps (sheet, word, slides, editor, forms, …) plus the
  React todo reference
- `bin/tardis-ts.ts` — CLI
- `native/crates/{core,js,cli,bench}` — Rust scene core, QuickJS host, native
  binary, benchmarks
- `docs/` — framework API, TSX, packaging, benchmarks, ADRs

## Verification

Run on 2026-12-07 in this checkout:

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
npm run parity:todo
```

Results:

- `npm test`: **48 files / 250 tests passed**
- `npm run build`: passed
- `npm run typecheck`: passed
- `npm run typecheck:apps`: passed after adding `site/landing-next` to
  `tsconfig.apps.json` excludes
- `cargo test --workspace`: **29 tests passed** (23 core + 3 js + 3 cli)
- native release build: passed
- screenshot smoke: wrote `/tmp/forms.png` (800×600 forms app)
- `npm run parity:todo`: **PASS** (web Δ ≤ 0.02px, web pixels 0.06%,
  native text ≤ 2px, native pixels 1.94%)

## Local changes needed for a clean test run

- `vitest.config.ts` excludes `archive/**`; otherwise Vitest discovers the
  archived desktop Node tests.
- `package.json` has `pretest` generating `site/docs/content.generated.ts`;
  without it the docs-nav test cannot resolve the module.
- `tsconfig.apps.json` excludes `site/landing-next`; that Next.js reference has
  its own package and its `next`/React types are not installed at the root.

## Next command

```sh
cd ~/Documents/GitHub/tardisjs
node dist/bin/tardis-ts.js dev examples/react-todo/app.tsx
# web host:
node dist/bin/tardis-ts.js dev examples/react-todo/app.tsx --target web
# parity oracle:
npm run parity:todo
```

## Traps

- The native CLI finds the binary at `native/target/release/tardis-ts-native`.
  Build it with `cd native && cargo build --release`.
- `npm test` needs the docs content generated; use `npm test` (pretest) or run
  `npm run site:content` first.
- Do not move `archive/desktop-runtime` back into the root; it is frozen.
- `main` is the only active branch. `tsx-framework` is at the same commit and
  is kept only as a worktree; do not add commits there.
- `node_modules` was reinstalled with `npm ci` after the fast-forward. The
  archived desktop `compiler/target` and `node/` directories are gone.
