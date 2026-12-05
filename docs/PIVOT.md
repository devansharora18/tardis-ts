# Pivot: a desktop runtime with HTML/CSS, not a framework

Status: accepted. Supersedes the "framework" framing in README/CLAUDE.md; the
framework is frozen and the pivot is the active plan.

## The product in one line

**Electron's developer experience, Tauri's footprint, browser-grade CSS, no
webview.** A Rust window + renderer that hosts a Node process; React apps render
into an HTML/CSS document that the Rust side lays out and paints.

## Why this and not "just a renderer library"

The framework asked developers to learn a new component model, a new compiler and
a new styling system. All three are costs with no payoff if the primitive layer
is HTML/CSS: React + CSS + Tailwind already exist, and the npm ecosystem is the
moat Electron has.

The pivot keeps what is expensive to build — window, input/IME, accessibility,
patch protocol, benchmarks — and replaces the parts that were cheap to build
badly: the TSX compiler, the "run once" component model, the bespoke styling.

## Research: how to get HTML/CSS in a native window

| Option | What it buys | Cost | Verdict |
|---|---|---|---|
| **A. Embed Servo** | Most complete HTML/CSS engine in Rust | Large dependency, embedding API still maturing, long build, hard to customise | Not for v1 |
| **B. Blitz stack** (html5ever + **Stylo** + **Taffy** + **Parley** + **Vello**) | Real CSS cascade and parsing, real layout, GPU paint, modular crates you can replace one at a time | Blitz is **beta**; forms, a11y and modern CSS are in progress, not done | **Chosen** |
| **C. Keep the custom scene tree + a CSS subset** | Zero new dependencies, already working | Not HTML/CSS compatible; every component is bespoke | Fallback for native-only widgets |
| **D. Use the OS webview (Tauri)** | Instant compatibility | That is Tauri; no differentiation, and webview memory is the thing buyers complain about | Rejected |

Facts behind the choice:

- Blitz is an HTML/CSS renderer built on `html5ever`, **Stylo** (Servo's style
  engine), **Taffy** for layout and **Parley** for text, painting through
  **AnyRender** with a **Vello** backend. It renders real sites without
  JavaScript (Wikipedia, old Reddit) and is self-described as beta, aiming at
  production quality. It explicitly does not aim for full browser features
  (no WebSockets, WebRTC, localStorage).
- **Vello** is GPU 2D rendering on `wgpu`; the GPU path preprocesses paths on the
  CPU (not fully GPU) and is less mature than the CPU path, which is the most
  mature renderer. Compute-accelerated rendering exists but is experimental.
- The existing repo is already on **taffy**; `cosmic-text` becomes `Parley`,
  `tiny-skia` becomes **Vello**. That is a renderer swap, not a rewrite of the
  whole surface.

Sources: [DioxusLabs/blitz](https://github.com/DioxusLabs/blitz),
[linebender/vello](https://github.com/linebender/vello).

## Architecture

```
┌────────────────────────────┐
│ Node process (napi-rs)     │  React 19 + react-reconciler
│  reconciler → DOM ops      │  div/span/input/img/button/scroll
│  CSS → Stylo style computed│  Tailwind/PostCSS run here, in node
└──────────┬─────────────────┘
           │ patch stream (existing protocol, extended with DOM ops)
┌──────────▼─────────────────┐
│ Rust host (winit)          │
│  DOM  ← html5ever          │
│  style← Stylo              │
│  layout← Taffy             │
│  text ← Parley             │
│  paint← Vello (wgpu)       │
│  a11y ← AccessKit          │
└────────────────────────────┘
```

Three decisions to fix now:

1. **JS runs in Node via napi-rs**, not QuickJS. The npm ecosystem is the reason
   people choose Electron. QuickJS remains a sandboxed mode later.
2. **The reconciler targets DOM nodes, not custom primitives.** `<div>`, `<span>`,
   `<img>`, `<input>`, `<button>`, `<textarea>`, `<a>`; styles by CSS text. This
   makes existing React component libraries plausible, which React Native's
   primitive model never allows.
3. **CSS support is a published table.** v1: display block/flex, box model,
   borders/radius, backgrounds (solid + gradient), typography, media queries,
   `:hover/:focus`, custom properties. Out: grid v1, transforms/animations,
   `position: sticky`, shadows. The table goes in the README so nobody guesses.

## Scope of the pivot

**Kept:** Rust core and scene diffing, input/IME/selection, AccessKit tree,
benchmark harness, example apps as reference fixtures, DOM host knowledge.

**Retired:** the TSX compiler, the custom JSX runtime, "components run once",
the signal-based styling, the `create` scaffolder templates, the framework
examples as the public product.

**New crates:** `tardis-dom` (html5ever + Stylo bridge), `tardis-layout`
(Taffy), `tardis-paint` (Vello), `tardis-node` (napi host),
`@tardis/react` (reconciler), `create-tardis-desktop`.

## Milestones and acceptance criteria

| # | Deliverable | Done when |
|---|---|---|
| M0 | Static page spike: HTML+CSS → winit window via Stylo/Taffy/Parley/Vello | Wikipedia article renders; cold start and RSS recorded |
| M1 | Interactive DOM: reconciler → nodes, `<input>` + IME, scroll, images | A React todo list runs; typing works; 1k-row list scrolls at 60 fps |
| M2 | App shell: napi host, `create-tardis-desktop`, Vite dev loop, packaging | `npx create-tardis-desktop` → dev window in under 60 s |
| M3 | Compatibility: forms, focus, a11y from DOM, CSS table published | Keyboard-only run of the todo app; AccessKit tree inspected |
| M4 | Honest benchmark vs Electron and Tauri on one identical app | RSS, cold start and installer size published, losses included |

Stop rule: if M1 misses 60 fps on the 1k list or RSS exceeds 60 MB, fall back to
option C for v1 and keep the HTML/CSS claim out of the pitch.

## Risks

- **Blitz is beta.** Pin the git revision, isolate its API behind `tardis-dom`,
  be ready to vendor a fork.
- **Stylo is a large dependency surface.** Budget a week for the bridge alone.
- **Forms and a11y are the known gaps** in the Blitz stack; the existing
  AccessKit work must be ported to the DOM tree.
- **GPU claims.** Vello GPU is less mature than its CPU path; ship with a CPU
  fallback and never say "GPU" without the number.
- **Positioning.** "React without a webview" is a small, real market (internal
  tools, dashboards, kiosks). Do not market it as a general web framework.

## M0 measurements (full stack, Linux, release build)

Fixture at 1280x800: html5ever + Stylo + Taffy + Parley, Vello CPU paint, PNG.
The eight real CSS fixtures render at Chrome parity.

| | Reference spike (tiny-skia) | Full stack (Vello CPU) |
|---|---|---|
| Wall clock, whole run | 0.01 s | **0.01 s** |
| Peak RSS | 19.5 MB | **31.2 MB** |

Bundled fonts keep both well under the 60 MB gate. The reference spike scans no
system fonts; the full stack builds a Fontique collection with
`system_fonts: false` and registers the same two Liberation files.

The headless GPU path (`--gpu-image`) works through `anyrender_vello`: **0.59 s /
136 MB** with llvmpipe. That is above the 60 MB gate, so it must be re-measured
on real hardware before replacing the CPU window. The GPU **window** needs DRI3;
Xvfb cannot present it. Stylo cascade, Taffy layout, Parley text, CPU paint and
window host are done.

## Closing the CSS gaps (grid, transforms, sticky)

Triage every unsupported property into one of four buckets. Anything outside
them goes on a public "not supported" list with a dev-mode console warning.

| Bucket | Features | Where the work is | Effort |
|---|---|---|---|
| Already in a dependency | **grid** (Taffy), `gap`, `aspect-ratio`, `flex-wrap` | Stylo → Taffy property mapping + fixtures | 1–2 wk |
| Renderer math | **transforms**, filters, opacity, clip-path | Paint pushes a `kurbo::Affine` stack (Vello takes an affine per draw); hit testing inverts it; AccessKit bounds go through the same matrix | ~1 wk |
| Frame pass | **sticky**, fixed, scroll-snap | One pass per scroll container: clamp sticky offset between containing block and scrollport, apply at paint + hit test | ~1 wk |
| Transpile fallback | rare long tail (`writing-mode`, `columns`) | PostCSS rewrite where safe, otherwise unsupported list | per case |

Reference output is captured, not imagined:

```sh
node scripts/e2e/css-fixtures.mjs
```

Status in the spike (2026-12-06): **grid, fixed, sticky and 2D transforms pass
all eight real fixture files** at 1280x800 through Blitz DOM (Stylo/Taffy/Parley)
and Vello CPU. The headless GPU path works; the GPU window needs DRI3. M1 React
host, M2 shell, M3 compatibility and M4 benchmark remain. The frozen TSX
framework lives in `archive/` as a graveyard and is not built.

Eight fixtures in `fixtures/css/` render in Chrome; the script records a PNG and
the facts the Rust renderer must reproduce (`/tmp/fixtures/report.json`, values
below from a 1280×800 run):

- `grid-basic` — three columns at x = 16 / 436 / 856, rows at y = 16 / 72
- `grid-span` — `.wide` is 829 px, exactly two columns plus the gap
- `transform-translate` — the moved box is at (100, 150), +60/+30 from static
- `sticky-top` — after scrolling 200 px the bar's top is 0
- `fixed-overlay` — 16 px from the right and bottom after scrolling
- `transform-rotate-hit` — `elementFromPoint` at the rotated centre returns `.tile`

Acceptance fixtures — one page per feature, screenshot-compared against Chrome at
1280×800 and 800×600, kept in `fixtures/css/` and run by the parity script:

`grid-basic`, `grid-span`, `transform-translate`, `transform-rotate-hit`,
`transform-nested`, `sticky-top`, `sticky-in-transform`, `fixed-overlay`.

Scope decisions to fix now: transforms are 2D (`translate`, `scale`, `rotate`,
`matrix`) — 3D and `perspective` are out of v1. Sticky is defined relative to the
nearest scroll container; sticky inside a transformed ancestor follows the
transformed box. Both are written into the CSS table, not discovered later.

## Non-goals

Browsers in the app, arbitrary JS from the network, WebRTC/WebSockets inside the
renderer, mobile, a second styling system.
