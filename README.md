# Tardis TS

[![ci](https://github.com/devansharora18/tardis-ts/actions/workflows/ci.yml/badge.svg)](https://github.com/devansharora18/tardis-ts/actions/workflows/ci.yml)

**TSX-native UI framework for Linux, macOS, Windows, and the web.**

Pre-alpha. One TSX entry runs in a native window (Rust renderer, embedded
QuickJS) or in a browser (DOM host). Mobile is deferred.

## Targets

| Target | Status |
|---|---|
| Linux (X11/Wayland) | Verified here: window, headless PNG, click e2e |
| macOS | CI build/test path; GUI smoke is a host check |
| Windows | CI build/test path; GUI smoke is a host check |
| Web | Verified in Chrome and jsdom; `dev`/`build`/`preview` |
| Mobile | Deferred |

## Quick start

```sh
npx create-tardis-app my-app
```

The alpha packages are published under the `alpha` tag. From this repository, run:

```sh
npm install
npm run build
node dist/bin/tardis-ts.js create
```

The scaffolder asks for platforms (native, web, or both), styling (Tardis style
objects or Tailwind on web), a template (counter, form, or 100k-row sheet), the
package manager, dependency install, and git initialization. Every prompt has
a non-interactive flag:

```sh
npx create-tardis-app my-app \
  --platform both --styling default --template sheet --pm npm --yes
```

Then:

```sh
cd my-app
npm install
npm run dev        # native, if selected
npm run dev:web    # browser, if selected
```

The generated app uses the same layout as `examples/`: `app.tsx` is the entry,
pages live in `pages/<name>/main.tsx`, components in `components/`, and pure
logic in `lib/`. The default counter is:

```
app.tsx
pages/home/main.tsx
components/Counter.tsx
```

No Rust is needed for the web target. `tardis-ts build --target web` writes
`dist/web/app.js` plus a generated `index.html`; `tardis-ts preview` serves it.
npm installs a prebuilt native runtime through optional platform packages; if
your platform is missing, build from source with
`cargo build --release --manifest-path node_modules/@devansharora18/tardis-ts/native/Cargo.toml`.
See [docs/PACKAGING.md](docs/PACKAGING.md).

### From this repository

```sh
npm install
npm run build
cargo build --manifest-path native/Cargo.toml
node dist/bin/tardis-ts.js dev examples/react-todo/app.tsx
node dist/bin/tardis-ts.js dev examples/react-todo/app.tsx --target web
```

## One app, two hosts

```tsx
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)

  return (
    <div style={{ padding: 32, gap: 12 }}>
      <h1>Tardis</h1>
      <p>Count: {count}</p>
      <button style={{ width: 200 }} onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </div>
  )
}

render(<App />)
```

`useState` returns a callable getter that JSX unwraps, so `{count}` and
`setCount(count + 1)` read like React while updates patch one text node. The
same module also exports `useMemo`, `useEffect`, `useCallback`, `useRef` and the
always-available `createSignal` primitives.

`@devansharora18/tardis-ts/web` boots the DOM host in a browser. In QuickJS there
is no `document`, so the import is a no-op and the native host receives the
same scene patches.

## Example applications

Four apps live in `examples/`, all on both hosts:

- **Tardis Word** (`examples/word`) — full-window rich Word editor with direct
  in-page editing, font family/size/color controls, bold/italic/underline,
  alignment, lists, styles, tables, links, ruler, navigation, and `.doc`
  export. Desktop uses the native rich-text engine: inline runs, click-to-caret,
  selection painting, split/merge, and undo. `--webview` keeps the web bundle as
  a fallback host. It follows the Paint tree (`pages/word`,
  `components/ribbons`, `lib/rich`, `lib/html`, `lib/state`) and has its own
  browser end-to-end harness (`npm run e2e:word`).
- **Tardis Sheet** (`examples/spreadsheet`) — full-window Excel-class ribbon,
  100,000 × 10 virtualized grid, in-cell and formula-bar editing, range
  selection, number formats, fill, undo/redo, sorting, duplicate removal,
  multiple sheets, save/open, and CSV export. It uses the Paint-style tree
  (`pages/sheet`, `components/ribbons`, and separate `lib/state`, `actions`,
  `keyboard`, and `formula` modules). The browser flow has its own end-to-end
  harness (`npm run e2e:sheet`). Compared with a Dioxus grid in
  [docs/SHEETS.md](docs/SHEETS.md).
- **Tardis Paint** (`examples/paint`) — responsive 1080p monochrome canvas
  that fills the window, CPU brush/eraser sizes, undo/redo, and PNG export.
  `app.tsx` is the `/` entry, `pages/paint/main.tsx` the page, `components/`
  one file per component, and `lib/` the shared engine/spec. The React
  reference and parity harness match Todo.
- **Tardis Todo** (`examples/react-todo`) — controlled `TextField`, `useState`
  arrays, `useMemo` filtering and add/toggle/remove in the terminal shell. The
  real React 18 reference in `examples-extra/react-todo-reference` is its
  oracle. Run `npm run parity:todo` to compare geometry, state, pixels, and
  screenshots; Paint has the same harness in `npm run parity:paint`.

The four share `examples/shared/office.tsx`, an original light Fluent-class
shell: title bar, ribbon or toolbar, status bar, drawn icons, and a per-app
accent. No vendor icons or artwork are copied.

Everything else — Slides, the old editor, PDF, Calendar, Contacts, Board, Chat,
Calculator, Weather, Photos, Forms, Directory, Counter, Starter, and both React
references — lives in `examples-extra/` and is no longer part of the site.
Tardis Code, a VS Code-class app built in Tardis TS, is the planned fifth
example.

## How it works

```
                         ┌─ native: QuickJS ─ taffy ─ cosmic-text ─ tiny-skia
app.tsx ─ compiler ─ bundle
                         └─ web: DOM host ─ CSS flex ─ browser text
```

- The compiler turns TSX into a retained scene tree; signals update nodes in
  place. There is no virtual DOM.
- Native: a small Rust core owns flexbox, text, and raster; the app runs in
  embedded QuickJS.
- Web: the same patch stream is applied to DOM elements; CSS flex replaces
  taffy, and the browser text engine replaces cosmic-text.
- The patch protocol is identical; only the host differs.

## Production surface

- **Virtualized lists** — `VirtualList` mounts only the visible window plus
  overscan. A 10,000-row app holds a few hundred scene nodes, not 20,000.
- **Router** — `createRouter`, `Router`, `Link`, and `matchPath` work natively
  (memory history) and in the browser (`history` + `popstate`).
- **Keyboard and focus** — pointer handlers resolve before focus moves, so a
  focus-triggered rebuild cannot swallow the press; `onKeyDown`/`onKeyUp`
  bubble; Enter/Space activates the nearest clickable ancestor; `focusNode(id)`
  sets focus explicitly.
- **Wheel scrolling** — native winit and DOM wheel events reach `onWheel`.
- **Images** — native decodes PNGs with a cached raster; web uses `<img>`.
- **Clipping** — `overflow: hidden` clips children in the native renderer, so
  virtual lists and nested content do not bleed.
- **Borders** — `borderWidth`, `borderColor`, and `borderRadius` draw inset
  rounded borders; the web base sets `border-style: solid` and a zero default
  width, so a width is always visible.
- **Accessible forms** — `TextField` and `Checkbox` with caret editing,
  selection, multiline, word/vertical navigation, IME composition, focus/blur,
  Tab/Shift+Tab traversal, `role`/`aria-*`, copy/cut/paste, and native
  `arboard`/web `navigator.clipboard` bridges.
- **Form state** — `createForm` (values, touched, errors, async validation,
  submitting, submit errors, reset) and `FormField` for labels/errors.
- **Inputs** — `Select` (combobox/listbox) and `RadioGroup` (roving focus) in
  addition to `TextField` and `Checkbox`.
- **Dialog** — modal overlay with `aria-modal`, a Tab focus trap, Escape close,
  and focus restoration.
- **Async data** — `createResource` (loading/error/refetch, `AbortSignal`,
  last-request-wins) and `createMutation` (mutate/loading/error/data, latest call
  wins, abort on dispose).
- **wgpu backend** — `tardis-ts run --backend wgpu` presents native frames through a
  wgpu surface (vsync, resize, HiDPI) with automatic fallback to softbuffer.
  Rasterization is still CPU; a GPU geometry pipeline is not implemented.
- **Native accessibility** — the scene maps to an AccessKit tree with roles,
  names, values, bounds, focus, and focus/click/set-value actions. Web renders
  semantic DOM elements with ARIA attributes.
- **SSR + hydration** — `renderToString`/`renderDocument` serialize the same
  scene tree without a DOM; `hydrate` takes over server markup on the client.
- **ScrollView** — wheel scrolling with a scrollbar for arbitrary content.
- **Boundary** — render errors and effect errors from the subtree show a
  fallback with reset instead of a blank screen.
- **Devtools** — `installDevtools()` from `tardis-ts/devtools` overlays the live
  scene tree and the patch stream.
- **HiDPI** — native layout stays logical; raster, text, surfaces, and input use
  the window scale factor. `tardis-ts-native --scale` covers headless images.
- **Semantic web output** — `button`, `h1`, `p`, `ul`, `li`, `label`, `strong`,
  and `em` render as real elements instead of generic divs.

## Measured performance

Release build, AMD Ryzen AI 7 350, core harness (patch + layout + paint):

| Workload | Before | Now |
|---|---:|---:|
| 1k rows, one text update | 50.1 ms | 1.97 ms |
| 10k rows fully mounted, update | 594.6 ms | 23.0 ms |
| 10k rows, virtualized window update | — | 0.55 ms |
| 10k rows, paint | 150.0 ms | 1.87 ms |

A fully mounted 10k-node scene is a stress case and still misses 60 fps on a
single update. The virtualized path is the production shape and passes with
headroom.

Same-machine startup/size baseline against Dioxus 0.6.3 desktop (first paint,
Xvfb, release): **Tardis 451 ms / 7.3 MB vs Dioxus 625 ms / 8.7 MB**.

Browser frame-time head-to-head (10k mounted rows, every row updated per frame,
Chrome): **Tardis 143.1 ms/frame (7.0 fps) vs Dioxus 93.2 ms/frame (10.7 fps)**.
Dioxus is ~1.54x faster on that stress workload; both miss 60 fps. Tardis wins
startup/size and native paint, and virtualized lists update in 0.55 ms. See
[docs/BENCHMARKS.md](docs/BENCHMARKS.md) for method and the optimization plan.

Virtualized spreadsheet scrolling with 100,000 rows is a tie: **Tardis 60.2 fps
(p95 17.5 ms) vs Dioxus 60.3 fps (p95 17.0 ms)**. The editor comparison with Zed
1.30.2: **410 ms / 45.5 MiB startup+RSS vs 624 ms / 363 MiB**. On the same
fully-mounted 10k browser update: Tardis 8.3 fps, Dioxus 12.3, React 6.0, and
React in Electron 4.1 fps. Zed wins on features; Tardis wins startup, memory,
size, and web support. See [docs/SHEETS.md](docs/SHEETS.md),
[docs/EDITORS.md](docs/EDITORS.md), and [docs/ELECTRON.md](docs/ELECTRON.md).

## Server rendering

Export the component and guard the client render:

```tsx
export function App() {
  const [name] = useState('Ada')
  return <h1>Hello {name}</h1>
}

if (typeof document !== 'undefined') render(<App />)
```

On the server:

```ts
import { renderToString, renderDocument } from '@devansharora18/tardis-ts/ssr'
import { App } from './app'

const body = renderToString(App)
const html = renderDocument(body, { title: 'My app', script: '/app.js' })
```

On the client:

```ts
import { hydrate } from '@devansharora18/tardis-ts/ssr'
hydrate(App, document.getElementById('app')!)
```

`renderToString` restores the host global and needs no DOM. `hydrate` renders
into a staging host, compares text content, warns on mismatch, then replaces the
server nodes with the live client tree. It is not node adoption and there is no
streaming yet.

## Docs site

Build the landing page and documentation site into `site/dist`:

```sh
npm run site          # build and serve at http://127.0.0.1:4173
npm run site:build    # build only, into site/dist
```

The landing page and docs site are Tardis TS apps; the docs content is generated
from `docs/*.md` by `scripts/build-docs-content.mjs`.

The landing page is a Tardis app too: `site/landing/app.tsx` is the entry,
`pages/landing/main.tsx` composes the page, `components/` holds one section per
file, `lib/content.ts` holds the copy and data, and `landing.css` is the
stylesheet the site build copies out. Shared chrome and tokens live in
`site/shared/`; the supporting pages live in `site/support-pages/`. Edit those
files and rebuild:

```sh
npm run site:build
```

The docs source lives in `site/docs/content/`. API pages are generated from the
public exports; hand-written notes live beside them. Run the full docs gate with
`npm run docs:check`: API coverage, component prop tables, snippet builds for
web and native, links, prose, CLI flags, 15 recipes, and the site build.
`npm run docs:gen` regenerates the API pages, prop tables, and recipe pages. `npm run docs:shots` captures the docs at 1440,
820 and 390. The docs build also writes `llms.txt` and `llms-full.txt`.

The old Next.js reference is archived at `archive/landing-next/`.
`node scripts/e2e/landing.mjs` screenshots the landing at 1440, 820 and 390,
checks the supporting pages and the light theme, and fails on console errors or
horizontal overflow. Light-theme contrast:

```sh
CONTRAST_THEME=light node scripts/e2e/contrast.mjs site/dist / /status/
```

## Deploy

The site builds to static files in `site/dist`. The repository includes a
`vercel.json` with the build command, output directory, trailing slashes, and
security headers.

1. Import the repository in Vercel.
2. Leave the root directory at the repository root.
3. Use Node.js 22 in the project settings.
4. Deploy. `vercel.json` runs `npm run site:build`.

From the CLI:

```sh
npx vercel
npx vercel --prod
```

Verify `/`, `/docs/`, and the four app routes after deploy.

## Commands

| Command | What it does |
|---|---|
| `npx create-tardis-app [dir]` | Create a project through the npm initializer |
| `tardis-ts create [dir]` | Interactive scaffolder (platforms, styling, template, pm, install, git) |
| `tardis-ts init` | Create a starter app in the current directory |
| `tardis-ts build [entry]` | Bundle native (`dist/app.js`) or `--target web` (`dist/web/app.js` + shell) |
| `tardis-ts run [entry]` | Build and open the native window |
| `tardis-ts dev [entry]` | Native: restart on change. `--target web`: serve + reload |
| `tardis-ts screenshot [entry]` | Native headless PNG; `--dump` writes scene JSON |
| `tardis-ts preview` | Serve a built web app |
| `npm run parity:todo` | React/Tardis todo parity: geometry, state, screenshots |
| `npm run parity:paint` | React/Tardis paint parity: PNG bytes, strokes, screenshots |
| `npm run pack:check` | Pack the npm tarball, install it in a clean project, typecheck it, and build web |
| `npm run publish:check` | Build, typecheck, test, and run the package check |
| `npm run e2e:sheet` | Spreadsheet end-to-end: 307 browser checks and screenshots |
| `npm run e2e:word` | Word end-to-end: 187 browser checks and screenshots |

Options: `--target native|web`, `--out`, `--minify`, `--css`, `--title`, `--width`,
`--height`, `--scale`, `--backend softbuffer|wgpu`, `--port`, `--dump`.
`npm run site` builds the landing page + docs site into `site/dist` and serves it at `http://127.0.0.1:4173`.

Entry resolution: `app.tsx`, `src/app.tsx`, `index.tsx`, `src/index.tsx`.

## Known limits

- Native props are reactive getters: use `props.title()`.
- Styles are objects, not CSS. Web maps them to CSS; native maps them to taffy.
- Web layout is DOM/CSS, native is taffy. The todo parity check holds native
  text within 2px and panels within 1px of the React reference; other examples
  do not have a reference yet.
- The web shell centers a fixed-size root (for example the 800×600 todo) in a
  larger viewport; full-window apps still fill the page.
- Dynamic arrays rebuild; keyed reuse is not implemented.
- Text input has selection, multiline, and IME commit/preview; pointer caret
  placement is not implemented.
- Clipboard is system-backed on web and native when a display is available.
- Native text clipping clips rectangles; `textOverflow: 'ellipsis'` truncates
  the first line and appends an ellipsis.
- Native accessibility trees use AccessKit; screen-reader behavior still needs
  host testing on macOS/Windows/Linux.
- Native HiDPI is handled with the window scale factor; verify on Retina hosts.
- Hydration adopts server DOM nodes in place (matching by structure, then
  updating styles/text/ARIA); the content comparison still warns on mismatch.
- No streaming SSR or data prefetch; no server bundle CLI yet.
- Boundary catches render and subtree effect errors; native core panics still
  keep the last frame.
- ScrollView needs an explicit content height; its scrollbar is draggable.
- Ellipsis is opt-in with `textOverflow: 'ellipsis'` (single line).
- The wgpu backend presents CPU-rasterized frames; it does not yet rasterize
  geometry/text on the GPU.
- Mobile is not started.
- Browser full-list updates are slower than Dioxus (see benchmarks);
  virtualized lists are the supported large-list shape.
- The editor has a basic per-line syntax highlighter, but no LSP, find/replace,
  multi-cursor, undo, Git, or terminal yet.
- The spreadsheet has no column-width resizing or CSV import; charts, pictures,
  comments, and filters are staged ribbon controls rather than live actions.
- Word is selection-level rich text on web. Native uses an editable block page:
  paragraphs, headings, lists, quotes, and code are live fields with
  block-level font, size, color, marks, alignment, and styles; table cells are
  read-only there. Pictures, charts, comments, and spelling are staged ribbon
  controls.
- Tailwind classes apply on web only; native uses the inline style objects.
- Scaffolding defaults install dependencies. The alpha packages use the `alpha`
  tag; `npx create-tardis-app` selects them.

## Docs

- [TSX guide](docs/TSX.md)
- [API reference](docs/API.md)
- [Examples catalog](docs/EXAMPLES.md)
- [Architecture](docs/native/architecture.md)
- [Frame protocol](docs/native/protocol.md)
- [Decisions](docs/DECISIONS.md)
- [TODO](docs/TODO.md)
- [Benchmarks](docs/BENCHMARKS.md)
- [Editor vs Zed](docs/EDITORS.md)
- [100k spreadsheet comparison](docs/SHEETS.md)
- [Packaging and signing](docs/PACKAGING.md)
- [Electron/React comparison](docs/ELECTRON.md)
- [Docs site source](site/docs/app.tsx), [landing source](site/landing/pages/landing/main.tsx)
- [Routing](docs/ROUTING.md): filesystem pages and the in-app router
- [Pivot proposal](docs/PIVOT.md): a desktop runtime with HTML/CSS, no webview
- [ADR 0003 — TSX-only v2](docs/adr/0003-tsx-only-v2.md)
- [ADR 0004 — web DOM adapter](docs/adr/0004-web-dom-adapter.md)
- [ADR 0005 — engine and performance strategy](docs/adr/0005-runtime-engine-and-performance.md)
