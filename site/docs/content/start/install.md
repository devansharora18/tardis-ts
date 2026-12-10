---
title: Install
description: Install Tardis TS and create a project that runs natively and on web.
group: Start
order: 1
---

# Install

This page installs Tardis TS and creates a project that runs natively and on web.

## Requirements

- Node.js 22 or newer.
- npm, pnpm, yarn, or bun.
- Linux, macOS, or Windows for the native target.
- Rust and cargo only when you build the native runtime from source.

The alpha package is not published yet. Build the CLI from this repository first.
Prebuilt platform packages are planned; until then, build the native runtime from source.
The web target needs no Rust.

## Create a project

```sh
npm install
npm run build
node dist/bin/tardis-ts.js create my-app
cd my-app
npm install
```

After a release, the same command is `npx create-tardis-app my-app`.

The scaffolder asks for a platform, styling, template, package manager, install, and git.
Pass `--yes` to accept the defaults.

```sh
node dist/bin/tardis-ts.js create my-app \
  --platform both --styling default --template counter --pm npm --yes
# after release: npx create-tardis-app my-app \
#   --platform both --styling default --template counter --pm npm --yes
```

## Templates

| Template | What it creates |
|---|---|
| `counter` | `app.tsx`, `pages/home/main.tsx`, `components/Counter.tsx` |
| `form` | A signup page, a form component, and `lib/validation.ts` |
| `sheet` | A 100k-row `VirtualList` page and `lib/sheet.ts` |

Every template uses the same layout as the examples.

## Run it

```sh
npm run dev        # native window
npm run dev:web    # browser
npm run build      # native bundle
npm run build:web  # web bundle and shell
npm run preview    # serve the web build
```

`--platform web` removes the native scripts. `--platform native` removes the web scripts.

## Native runtime

If your platform package is missing, build the runtime once.

```sh
cargo build --release --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml
```

Then run `npm run dev` again.

## Rules

- Use the scoped package name. `npx tardis-ts` resolves no published package.
- Tailwind applies to the web target only. Native uses the inline style objects.
- The generated project imports `@devansharora18/tardis-ts/scene` and `@devansharora18/tardis-ts/web`.

## Common mistakes

Wrong: `npx tardis-ts create my-app` (unscoped package)

Right: `node dist/bin/tardis-ts.js create my-app` in this repository, or `npx create-tardis-app my-app` after a release

Wrong: run the app with `node app.tsx`.

Right: run `npm run dev` or `npm run dev:web`. The CLI compiles TSX first.

## See also

- [First app](first-app.md)
- [Project layout](project-layout.md)
- [CLI](../reference/cli.md)
