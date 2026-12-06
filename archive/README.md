# Archive

This directory holds the **retired desktop runtime** (2026) and nothing the
active TSX framework needs. The active product is the TSX-native framework at
the repository root: [`../README.md`](../README.md).

## What is buried here

| Path | What it was |
|---|---|
| `desktop-runtime/` | Blitz/Vello native runtime, Node + napi React host, benchmark apps, packages, examples and the Track 3C TSX→Rust compiler |
| `desktop-runtime/docs/` | Desktop-runtime context, benchmarks, ADRs and handoff |
| `desktop-runtime/native/` | Blitz renderer, `tardis-runtime`, DOM reference, window code |
| `desktop-runtime/compiler/` | Track 3C TypeScript-subset compiler and fixtures |

## Why keep it

History and benchmark evidence. The active framework is the archived TSX code
that was restored from `archive/framework`; it is built and tested from the
repository root.

## If you must build the desktop runtime

It is frozen and not wired into the active `package.json`. The last handoff is
[`desktop-runtime/docs/HANDOFF.md`](desktop-runtime/docs/HANDOFF.md). Expect
drift: dependencies, native targets and CI are not maintained.
