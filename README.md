# Tardis

**A desktop runtime that renders HTML/CSS natively, with React on top and no
webview.** Electron's developer experience, Tauri's footprint, browser-grade
CSS.

Status: **M0 renderer complete; M1 interactive, M2 scaffold and packaging
started.** React runs in a native window with controlled input, selection,
clipboard and winit IME. `npm run desktop` opens an app, and
`create-tardis-desktop` writes a project that can be packed into a 10.9 MB
tarball, a 10.9 MB AppImage or an 8.3 MB RPM and run on system Node. Real-IME
testing and a true cold boot are ahead. The old TSX framework is frozen in
[`archive/`](archive/README.md).

## What works now

| Stage | Implementation |
|---|---|
| Parse | **html5ever 0.39** |
| Cascade | **Stylo 0.24** through `blitz-dom` 0.3 |
| Layout | **Taffy 0.16** — flexbox + grid |
| Text | **Parley 0.13** |
| Paint | **Vello GPU** headless + **Vello CPU** window |
| Window | winit 0.29 + softbuffer, resizable 1280×800 |
| Host | **napi-rs 3** + `@tardis/react` + native `NativeWindow` (input, selection, clipboard, IME) |
| A11y | not wired yet |

`blitz-spike` renders the real fixture files, including their `<style>` blocks.
Fifteen tests cover grid positions, span, fixed insets, both sticky cases,
viewport resize relayout, pixel checks for translate, nested scale, rotation,
the fixed overlay, file/HTTP/data-URI images and placeholder paint. The HTTPS
test is ignored by default because it needs network access. The window handles
resize and wheel scroll.
`dom-spike` is a smaller hand-built reference with its own tag/class rules,
Taffy 0.5 and tiny-skia paint; it keeps the original 8/8 comparator green.

## Tardis Compiler (alpha)

The Track 3C prototype compiles a **React TSX subset** to a native Rust binary
with no Node and no JavaScript engine:

```sh
cargo install --path compiler
tardis new my-app
tardis check my-app/app.tsx
tardis run my-app/app.tsx
cargo run --manifest-path compiler/Cargo.toml -- run compiler/fixtures/counter.tsx
cargo run --manifest-path compiler/Cargo.toml -- build compiler/fixtures/list.tsx --out /tmp/tardis-list
```

![Compiled Tardis list](docs/screenshots/compiled-list.png)

![Compiled tasks](docs/screenshots/compiled-tasks.png)

On the 1k-row page it uses **42.5 MB RSS**, matches Dioxus Native on typing
(4.81 ms, inside its 4.2–5.5 ms band) and produces a **23 MB** binary and a
**9.5 MB** standalone tarball. In the latest run it also started faster than
Dioxus Native (29.9 ms vs 48.2 ms ready), and a click that changes state paints
in **8.93 ms** median. It is a subset — components, props and
children, `useState` and `useEffect` with cleanup (including per-row keyed
state and effects in lists and conditional branches), keyed DOM row identity,
JSX, conditional elements, setter events, `Array.from` lists, string/object-array
`.map` with index, spread/length/negative slice, nested field access, `.filter` and
derived locals in App and components — not full React compatibility. See
[`docs/COMPILER.md`](docs/COMPILER.md) and
[`docs/BENCH-COMPILER.md`](docs/BENCH-COMPILER.md).

## Run it

Requires Rust 1.96+ and OpenSSL 3 (`openssl-libs` on Fedora) for HTTPS
images. Packaged apps need the same OpenSSL runtime.

```sh
# Render one real fixture to /tmp/blitz.png (transform-translate,
# fixed-overlay, grid-basic, grid-span, sticky-top, sticky-in-transform,
# transform-nested, transform-rotate-hit)
cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- grid-basic

# Render every fixture to /tmp/blitz-<name>.png
cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- all

# Render one fixture through the GPU path (needs a Vulkan device)
cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- --gpu-image grid-basic
# → /tmp/blitz-gpu-grid-basic.png

# Open a real window (X11/Wayland); close it to exit
cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- --window grid-basic

# Native interactive HTML (pointer/keyboard/focus via Blitz shell)
cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- --interactive interactive

# React in a native window (Linux; needs DISPLAY)
node --test node/test/window.test.mjs

# Run the demo React app in a native window
npm run desktop:demo
# TSX through the Vite dev loop
npm run desktop:dev

# Scaffold a new app (uses the local runtime path until it is published)
node packages/create-tardis-desktop/index.mjs /tmp/my-app
cd /tmp/my-app && npm install && npm run dev

# Package an app: dist/ + dist.tar.gz, runs with system Node 20+
cd /tmp/my-app && npm run build && ./dist/tardis

# AppImage (needs appimagetool on PATH)
APPIMAGETOOL=/path/to/appimagetool npm run appimage && ./my-app.AppImage

# Fedora RPM (needs rpmbuild; installs to /opt, requires Node 20+)
npm run rpm && sudo rpm -i my-app-0.0.0-1.x86_64.rpm

# Run all renderer tests
npm run test:render

# Build and test the Node addon
npm run build:node
npm run test:node
node -e "const t=require('./node/tardis.node'); require('fs').writeFileSync('/tmp/n.png', t.renderHtml('<h1>hi</h1>'))"
node -e "const t=require('./node/tardis.node'); const d=new t.NativeDocument('',400,200); const v=d.createElement('div'); d.setAttribute(v,'style','width:100px;height:50px;background:red'); d.setText(v,'hi'); d.appendChild(d.body(),v); require('fs').writeFileSync('/tmp/dom.png', d.renderPng())"

# React over the native DOM (static render + commit updates)
npm run test:react

# Chrome oracle for the hand-built reference
node scripts/e2e/css-fixtures.mjs
node scripts/e2e/spike-fixtures.mjs
```

`npm run render -- grid-basic`, `npm run render:all` and
`npm run render:window -- grid-basic` are aliases for the same commands.
The hand-built reference is still available as `npm run spike -- grid`.

On a headless Linux host, run the window on Xvfb and force X11:

```sh
Xvfb :65 -screen 0 1400x900x24 &
DISPLAY=:65 WINIT_UNIX_BACKEND=x11 \
  cargo run -q --manifest-path native/Cargo.toml -p blitz-spike -- --window grid-basic
```

## Examples

### Dashboard

![Tardis dashboard](docs/screenshots/dashboard.png)

A light workspace with a dark sidebar, grid cards, a filterable project table,
an activity feed, and controlled state. Rendered in a native window.

```sh
npm run example:dashboard
```

### Editor shell

![Tardis editor](docs/screenshots/editor.png)

A VS Code-like editor with a real file tree, tabs, syntax-colored code, a
minimap, terminal prompt and status bar. Files are read from
`examples/editor/workspace`; **EDIT** switches to a multiline textarea and
**SAVE** writes the buffer back to disk. The Explorer toolbar creates folders
and files, renames and deletes them with inline forms. Selection, Shift+arrows
and Ctrl+A/C/V work in the textarea. Monospace text is bundled with the runtime.

```sh
npm run example:editor
```

The same UI also runs under Electron for shell parity:

```sh
npm run example:editor:electron
```

The launcher follows the current Wayland/X11 session. On Wayland it forces
Electron's Wayland backend; on X11 it uses the existing `DISPLAY` and
`XAUTHORITY`. For Xvfb benchmarks:

```sh
TARDIS_FORCE_X11=1 DISPLAY=:67 npm run example:editor:electron
```

Tardis uses the native window and Node `fs` directly; Electron uses React DOM
and an IPC file bridge. Both render the same `examples/editor/ui.tsx`.

### Docs site

![Tardis docs site](docs/screenshots/docs.png)

A searchable documentation site rendered by Tardis itself: grouped sidebar,
scrollable content, code blocks, callouts, benchmark tables, an on-this-page
column and previous/next navigation.

```sh
npm run example:docs
```

### Landing page

![Tardis landing page](docs/screenshots/landing.png)

The public pitch, rendered by Tardis: hero, native-window mockup, benchmark
bars, code sample, example cards and footer. Captured at 1280×2350.

```sh
npm run example:landing
```

### Terminal

![Tardis terminal](docs/screenshots/terminal.png)

A simulated shell with tabs, ANSI-style colored spans, command input, status bar
and a dark/light theme command. It is a UI demo, not a real PTY.

```sh
npm run example:terminal
```

### File manager

![Tardis file manager](docs/screenshots/file-manager.png)

A real folder tree under `examples/file-manager/files`: places sidebar,
breadcrumbs, list/grid views, search, selection, size/modified metadata and a
details pane.

```sh
npm run example:files
```

### Chat

![Tardis chat](docs/screenshots/chat.png)

A native messenger with conversation switching, unread badges, avatars, message
bubbles and a composer. Messages are local React state; no server or persistence.

```sh
npm run example:chat
```

### Gallery

![Tardis gallery](docs/screenshots/gallery.png)

A real image gallery using the new local `file://` provider. It renders eight
1280×800 project captures with filters, search cards and a lightbox.

```sh
npm run example:gallery
```

### Compiled tasks

![Compiled tasks](docs/screenshots/compiled-tasks.png)

The same React authoring model, compiled to a **native binary with no Node
runtime**: components, children, effects, state arrays, `.map`, spread and
conditional text. This is the Track 3C compiler example.

```sh
npm run example:compiled
```

## Repository map

```
native/crates/blitz-spike/  M0 full stack: Blitz DOM (Stylo/Taffy/Parley) + Vello
  src/lib.rs                shared renderer + napi addon entry points
node/                       generated tardis.node + Node/React/window tests
compiler/                   TSX subset → Rust → native binary
native/crates/tardis-runtime/  Element tree, signals, patcher, window
packages/react/             @tardis/react reconciler + mount()
packages/create-tardis-desktop/  scaffold CLI
bin/tardis.mjs              desktop runner: node app.mjs
bin/tardis-pack.mjs         packaged app builder (system Node)
bench/desktop/              shared app + Vite/Electron/Tauri/packaged hosts
bench/desktop/dioxus/       same 1k page in Dioxus Native (Rust host)
bench/typing/               typing-latency app + Electron host
bench/typing/dioxus/        typing page in Dioxus Native
examples/editor/electron/   Electron host for the shared editor UI
examples/native-react/      first React desktop example
examples/dashboard/         dashboard example (grid, table, state)
examples/editor/            shared VS Code-like UI, Tardis + Electron hosts
examples/docs/              documentation site (content + nav + tables)
examples/landing/           landing page (hero, benchmark, examples)
examples/terminal/          simulated shell (tabs, spans, command state)
examples/file-manager/      real folder tree, list/grid, details
examples/chat/              conversations, messages, composer
examples/gallery/           real screenshots, filters, lightbox
examples/compiled-tasks/    React TSX compiled to a native task app
docs/screenshots/           committed example captures
native/crates/dom-spike/    hand-built reference renderer and comparator
native/assets/              bundled Liberation Sans + Mono regular/bold
fixtures/css/               eight Chrome acceptance pages + interactive form
scripts/e2e/                Chrome oracle + reference comparator
docs/                       PIVOT, CONTEXT, HANDOFF, DECISIONS, TODO, BENCH-*
archive/                    frozen TSX framework — graveyard, not built
```

Measured in release on this host: **0.01 s / 31.2 MB** for the full-stack CPU
fixture render. The GPU image path is **0.59 s / 136 MB** with software Vulkan
(llvmpipe), above the 60 MB gate — measure it on a real GPU before claiming it.
The React 1k-row benchmark is **8.21 ms scroll (122 fps)**, **47.03 ms for a
full React update**, and **131.9 MB RSS**; see
[`docs/BENCH-RENDER.md`](docs/BENCH-RENDER.md). The desktop comparison on the
same 1k-row React app: packaged Tardis **369 ms / 121.7 MB RSS** and a
**10.9 MB tarball**, Tauri **516 ms / 334.7 MB** and an **11.1 MB binary**,
Electron **450 ms / 497.0 MB** and a **275 MB runtime**; see
[`docs/BENCH-DESKTOP.md`](docs/BENCH-DESKTOP.md). A Dioxus Native port on the
same Blitz + Vello CPU renderer runs the same 1k page at **48 MB desktop
RSS / 4–5.5 ms typing**, isolating the Node/React host as the remaining cost
([`docs/BENCH-DIOXUS.md`](docs/BENCH-DIOXUS.md)). Typing latency is **6.99 ms**
on Tardis and **4.72 ms** on Electron in the external X11 harness
([`docs/BENCH-TYPING.md`](docs/BENCH-TYPING.md)). The same editor UI on both
shells: Tardis **374 ms / 116 MB RSS**, Electron **530 ms / 481 MB**; editor
typing is **9.50 ms** vs **6.68 ms** ([`docs/BENCH-EDITOR.md`](docs/BENCH-EDITOR.md)).
Scroll meets the gate; full
updates and RSS do not yet. Node alone is 51 MB, so the 60 MB gate cannot be met
with the Node host as designed.

## What is next

1. **Verify IME composition** on a real input method.
2. **System package and true cold boot** for M4; the AppImage is done.
3. **Fix the 1k-row update and RSS**: scroll is 122 fps, but full update is
   47.03 ms and RSS is 131.9 MB; Node alone is 51 MB. Dioxus Native on the same
   renderer is 48 MB / 4–5.5 ms typing, so the host is the remaining cost.
4. **M1**: 1k-row list at 60 fps; file/data/HTTP images render.
5. **M3 compatibility**.
6. **M5**: many examples, including a VS Code-like editor replacing Electron,
   plus a landing page and docs site built with Tardis.

Networking is required for new crates. The exact work and host commands are in
[`docs/TODO.md`](docs/TODO.md). The stop rule is still honest: 60 fps on a
1k-row list and under 60 MB RSS, or the HTML/CSS claim comes out of the v1
pitch. Dioxus Native clears the RSS target on the same renderer; the Node host
does not.

## License

MIT. See [LICENSE](LICENSE).
