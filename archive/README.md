# Graveyard

This directory holds the **frozen TSX framework** and everything that only
existed to support it. **It is not maintained and is not built by CI.** Do not
add features here; do not use it as a dependency of the desktop runtime.

The active product lives at the repository root: a Rust window + HTML/CSS
renderer with React planned on top and no webview. Start at
[`../README.md`](../README.md) and [`../docs/PIVOT.md`](../docs/PIVOT.md).

## What is buried here

| Path | What it was |
|---|---|
| `framework/src/` | TSX compiler, scene runtime, web DOM host, SSR, devtools |
| `framework/test/` | Vitest suites for the framework |
| `framework/examples/` | 16 frozen framework apps (calculator, sheet, editor, …) |
| `framework/site/` | Landing, docs app, Next.js reference |
| `framework/bench/` | Framework benchmarks (Electron, Dioxus, web frame) |
| `framework/bin/` | `tardis-ts` CLI entry |
| `framework/package*.json`, `rollup*.js`, `tsconfig*.json` | Framework build/package config |
| `framework/scripts/` | Site builders, packaging, parity/contrast checks |
| `native/crates/{core,js,cli,bench}/` | The old scene renderer, QuickJS host, native CLI and benchmarks |
| `docs/` | Framework-era API, TSX, packaging, benchmarks, ADRs, native protocol |
| `CLAUDE.md` | Framework-era agent brief |
| `github/workflows/` | Framework CI and release workflows |

## If you must build it

The archived Rust crates still reference each other by relative path, but there
is no workspace manifest here. Recreate one with `crates/core`, `crates/js`,
`crates/cli` and `crates/bench` as members, restore the framework's
`package.json` and `package-lock.json`, then install from npm. Expect drift:
none of that is exercised by the current repo.

## Why keep it

The recently completed desktop runtime reused the bundled Liberation Sans fonts
and the winit + softbuffer window pattern. History and working examples are
useful evidence; the build is not.
