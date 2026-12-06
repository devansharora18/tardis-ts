# Decisions — v2 rewrite

Assumptions and choices made during the TSX-native rewrite, newest first.

| # | Decision | Reason |
|---|---|---|
| 1 | Package name stays `@devansharora18/tardis-ts`; version `2.0.0-alpha.0` | The npm identity is the asset |
| 2 | `.tardis` and every v1 artifact are removed, not deprecated | Explicit directive; a dual surface doubles the compiler and docs |
| 3 | App imports use `@devansharora18/tardis-ts/scene`; the bundler also aliases `tardis-ts/scene` | Imports match the published package; short alias stays for generated/legacy code |
| 4 | Native desktop is the first target; web follows through a DOM patch adapter | Native proves the renderer; web reuses the same scene runtime |
| 5 | TSX compiles to a retained scene tree, not a VDOM | One operation per change, no virtual tree diff |
| 6 | Non-event JSX props compile to getters | Fine-grained updates without re-running components |
| 7 | Event props (`on[A-Z]`), `key`, `ref`, function props stay unwrapped | Wrapping callbacks would turn them into getters of functions |
| 8 | The compiler is a TypeScript transformer inside `ts.transpileModule` | Reuses the TypeScript parser; no second grammar |
| 9 | Intrinsic tags are a closed set (`div`, headings, `p`, `button`, …) | Readable JSX without a CSS engine |
| 10 | Layout is flexbox via taffy; no CSS parser | Styles are typed objects |
| 11 | v0 renders with tiny-skia on the CPU | Works headless and without a GPU; wgpu swaps in later |
| 12 | Patch protocol v0 is JSON; the op set is stable | Debuggable bring-up; binary is a transport change |
| 13 | Text uses bundled Liberation Sans regular/bold | Deterministic output without system fonts |
| 14 | Dynamic arrays rebuild; keyed reuse is deferred | Correctness first; reconciliation is M5 |
| 15 | The docs site, 19 demos, and VSCode grammar are removed | They only compile with v1; new docs are Markdown |
| 16 | Rust crates live under `native/` in this repo | Compiler and renderer must version together |
| 17 | Headless defaults: 800×600, background `#0a0a0a` | Matches golden-image tests |
| 18 | Native binary is built from the repo, not shipped in the npm tarball yet | Platform packaging is M6; `TARDIS_TS_NATIVE_BIN` is the escape hatch |
| 19 | `tardis-ts dev` restarts the process; no in-process hot re-eval | Simpler than QuickJS state migration; fast enough for v0 |
| 20 | The window is 1x scale; HiDPI deferred | Requires a coordinate/scale pass through layout and input |
| 21 | Text is not clipped; images render as placeholders; scroll offsets are stored but not painted | Kept the v0 surface honest and small |
| 22 | End-to-end proof uses `--click x,y` plus `--dump` | Hit testing and signal updates verified without a GUI driver |
| 23 | Window mode is compiled in by default; headless builds use `--no-default-features` | CI needs no X11/Wayland |
| 24 | The old v1 signals implementation is gone; scene/signals is the only graph | No dual runtime |
| 25 | Web uses a DOM patch adapter, not a canvas/WASM renderer | Keeps text selection, accessibility, and browser layout; no WASM payload (ADR 0004) |
| 26 | Mobile is explicitly deferred | Desktop and web must be solid first |
| 27 | The same TSX entry imports `@devansharora18/tardis-ts/web` for its side effect | In QuickJS `typeof document === 'undefined'`, so the import is a no-op |
| 28 | Web maps scene styles to CSS flex with `box-sizing: border-box` | Matches taffy sizing; line heights are explicit to reduce drift |
| 29 | `build --target web` writes `dist/web/app.js` plus a generated `index.html` | One command produces a servable app |
| 30 | Web dev reload polls `/__tardis_ts_version` every 700ms | No WebSocket or extra dependency; works with any static server |
| 31 | CI runs a Linux/macOS/Windows matrix | Compile/test coverage; GUI smoke remains a host check |
| 32 | npm scripts use Node for clean/chmod instead of `rm`/`chmod` | Windows compatibility |
| 33 | The native e2e builds into `native/target/headless` | Tests must not overwrite the window-enabled binary |
| 34 | The native e2e appends `.exe` on Windows | Cross-platform binary lookup |
| 35 | The default build target stays native; web is `--target web` | The native renderer is the differentiator; web is explicit |
| 36 | QuickJS stays for the alpha but is not the performance engine; V8 is gated on benchmarks | ADR 0005; QuickJS was a size/simplicity choice, not a speed claim |
| 37 | No performance claim without pre-registered benchmarks; publish losses | Anti-reward-hacking; the harness must be able to show Tardis losing |
| 38 | "Better than Dioxus" means 1.25x on 4 of 6 primary metrics, no >10% regressions, feature parity, and TSX DX | One microbenchmark is not a framework win |
| 39 | Frame-critical work moves to Rust: virtualization, incremental layout, glyph atlas/batching, wgpu | The JS engine cannot fix rendering cost |
| 40 | Style/text updates apply in place after validation; structural patches keep the atomic clone | The clone was O(n) per update; patch apply is now ~0.003 ms |
| 41 | The taffy tree persists across style/text updates | Rebuilding 10k nodes dominated updates (445 ms -> ~21 ms layout, 23 ms total) |
| 42 | Paint culls offscreen subtrees and clips `overflow: hidden` | 10k paint 150 ms -> 1.9 ms; virtual lists do not bleed |
| 43 | 10k rows require virtualization; the virtual window is the production shape | Fully mounted 10k still updates in 23 ms; the 40-node window updates in 0.55 ms |
| 44 | Dioxus desktop is a startup/size baseline only | No frame-time instrumentation; web blocked without wasm toolchain; no blanket claim |
| 45 | Intrinsic tags travel in create ops; web renders real semantic elements | Restores button/heading/paragraph/accessibility semantics lost by generic divs |
| 46 | `role`/`tabIndex`/`aria-*` travel in an `a11y` op | Web sets attributes; native stores them for accesskit; native ignores visually |
| 47 | Pointer down sets focus, fires blur/focus/pointerdown; up fires pointerup/click | A usable focus lifecycle without a platform focus tree |
| 48 | TextField is a scene composition, not a native input node | Same TSX on both hosts; single-line caret editing now, IME/native input later |
| 49 | Clipboard uses memory + navigator.clipboard + native arboard | Works without a display; system clipboard where available |
| 50 | Selection, multiline, and IME are deferred | They require platform text/IME plumbing, not fakeable in this slice |
| 51 | `createForm` owns values/touched/errors/submitting; no schema dependency | Apps own validation rules; the form owns state transitions |
| 52 | `createResource` ignores stale responses instead of cancelling | No AbortSignal plumbing yet; correctness is preserved, cancellation is TODO |
| 53 | Form errors surface after touch or submit | Avoids showing errors while a user is first typing |
| 54 | `TextField` exposes `onBlur` for form integration | Touched/error state needs a blur boundary |
| 55 | SSR uses a StringHost over the same patch stream | No second renderer or compiler; inline styles and semantic tags match the client |
| 56 | Hydration is a verified remount, not node adoption | The scene runtime emits direct DOM ops; comparing text and replacing nodes is deterministic, adoption is future work |
| 57 | Web and SSR share style/tag/default tables | Server and client markup must not drift |
| 58 | No streaming SSR or data prefetch yet | The API is synchronous and factory-based; streaming needs a different host |
| 59 | ScrollView uses an absolute inner offset plus parent clipping | No native scroll node; works identically on web and native; content height is explicit |
| 60 | Boundary catches render-time errors, not effect errors | Effect errors are caught/logged by the signal graph; routing them needs an error sink |
| 61 | HiDPI keeps layout logical and scales raster/text/bounds | One layout model; crisp text; input divides physical coordinates by scale |
| 62 | Headless `--scale` produces physical PNG dimensions | Lets CI verify HiDPI raster without a Retina display |
| 63 | Text selection is an anchor + active caret pair | Shift+movement extends from the anchor; plain movement collapses; one model for mouse and keyboard |
| 64 | Multiline fields render one scene row per line | Avoids relying on host newline layout; selection and caret split per line |
| 65 | Vertical caret movement keeps a goal column | Matches editor behavior through short/long lines; reset on horizontal movement and edits |
| 66 | Tab order is document order of nodes with `tabIndex >= 0` | Predictable and host-neutral; no CSS-layout hit-testing in JS |
| 67 | IME uses a hidden focused textarea on web | Composition events require a real editable; the scene caret stays the source of truth |
| 68 | Native IME commits arrive as `text` events, preedit as composition updates | Keeps platform IME out of the editor model; same event shape on both hosts |
| 69 | Scene focus is a `focus` patch op | Native accessibility must follow the real focused node; web ignores it and uses DOM focus |
| 70 | Source tags travel to the native core | Accessibility roles need `button`/`h1`/`ul` semantics, not just view/text kinds |
| 71 | Text inside controls is excluded from the AccessKit tree | The control's name carries the text; duplicate static-text children confuse screen readers |
| 72 | Devtools subscribes to flushed patches instead of polling | Zero work when not installed; shows exactly what the host received |
| 73 | Error boundaries capture the error context of effects created during content | Scopes failures to the subtree without a global error sink |
| 74 | Effect context is re-established while effects run | Nested effects created later still report to the same boundary |
| 75 | Scrollbar dragging uses scene pointer move events with the pressed node as target | The thumb id stays stable; pointer capture works when the cursor leaves the thumb |
| 76 | Ellipsis truncates at paint time with a binary search over character prefixes | No layout API change; correct glyph widths from cosmic-text |
| 77 | Select renders its list in layout instead of a floating overlay | Hit-testing and focus work identically on both hosts; no portal layer yet |
| 78 | Form async validation runs at submit time | Avoids racing per-keystroke validation; sync rules still update immediately |
| 79 | Submit rejections become `submitError` | Forms should not produce unhandled rejections; callers can render the error |
| 80 | Resources abort the previous request | `fetch` stops work and stale responses are already token-guarded |
| 81 | Hydration adopts server nodes by structural order, not scene ids | Server and client id counters can differ; DOM order is stable and patch ids are remapped |
| 82 | Unclaimed server nodes are removed after the first flush | Prevents stale markup surviving a shorter client tree |
| 83 | The Dioxus web loss is published, not hidden | The benchmark was pre-registered as same-workload; changing the workload after seeing results would be reward hacking |
| 84 | Web patches bypass JSON and pass objects to the host | Cuts serialization on every flush; native keeps the JSON protocol |
| 85 | Borders are inset, not centered on the layout box | Prevents clipping at parent edges and keeps hit/layout bounds stable |
| 86 | wgpu is a presentation backend first | Surface/vsync/resize infrastructure without claiming GPU rasterization; a geometry pipeline is a separate project |
| 87 | wgpu init panics are caught and fall back to softbuffer | A bad adapter must not take down the window |
| 88 | Buttons and anchors get a default `tabIndex` of 0 | Native Tab traversal needs an explicit scene tab order; web also gets the attribute |
| 89 | Dialogs stay mounted and toggle `display` | Keeps the panel id stable for the focus trap and restores focus reliably |
| 90 | The CI matrix runs on Node 22 + Rust 1.96 on Linux, macOS, and Windows | Rust 1.96 avoids the `objc2 0.4` breakage with newer compilers until accesskit/winit are upgraded |
| 91 | Mutations track the latest call only | Concurrent writes should not let an old response overwrite newer state |
| 92 | Scaffolder prompts for platforms, styling, template, package manager, install, and git | Matches the Flutter-style onboarding the user asked for; flags cover CI and non-TTY runs |
| 93 | Tailwind is web-only; `className` becomes a web `class` attribute and native ignores it | Native has no CSS engine; inline style objects remain the cross-platform baseline |
| 94 | Editor UI follows VS Code interaction patterns with original styling/assets | Familiar layout without copying Microsoft artwork, icons, or code |
| 95 | Dioxus spreadsheet is a rendering baseline, not a feature clone | Isolates the virtualized 100k-row frame path; formula/app parity would measure app code |
| 96 | Zed comparison reports startup/RSS/size and a feature table, not typing latency | No low-latency input instrumentation that can sample both apps fairly |
| 97 | The editor highlighter tokenizes each visible line, not the document | Keeps it reactive and cheap for the demo; tree-sitter is the production path |
| 98 | Native `localStorage` is a JSON file per app under the platform data dir | Examples persist on desktop without a browser; `TARDIS_TS_STORAGE_DIR` overrides it |
| 99 | Native `fetch` is a synchronous ureq bridge resolved through a Promise shim | Small API surface; the host drains the QuickJS job queue after dispatch |
| 100 | Pointer events carry local coordinates relative to the hit element | Paint/grid apps need element-local coordinates; both hosts provide them |
| 101 | PDF editor is web-only | PDF.js rendering, canvas, and Blob downloads are browser APIs; the other 15 examples run on both hosts |
| 102 | Landing/docs use a light Cobalt material with cut corners and keycaps | Devtool content, one cobalt accent, no gradients/rounded cards/shadows |
| 103 | Site content is generated from `docs/*.md` at build time | One source of truth; the docs site cannot drift from the repository docs |
| 104 | Electron benchmark runs the same React workload | Comparability with React web; Electron is measured under Xvfb software rendering |
| 105 | Example apps use an original Fluent-class light desktop system with per-app accents | Excel/Word/Slides-class interaction models, but no vendor icons, artwork, or trademarks are copied; the app names are Tardis Sheet/Word/Slides |
| 106 | Web borders default to `border-style: solid`, `border-color: transparent`, `border-width: 0` | A width set by an app was previously invisible on web because the default style is `none`; the zero default keeps layout stable |
| 107 | Pointer handlers resolve before focus moves on pointer down | Focus-triggered rebuilds could destroy the pressed control before it saw the event, breaking checkboxes and segmented controls inside forms |
| 108 | TextField's initial value read is untracked | A dynamic region around a field was subscribing to the field's value, rebuilding the field on every keystroke and losing focus; the field's own render still tracks the value |
| 109 | Images accept `draggable: false` as a host attribute | Prevents the browser's native image drag from cancelling pointer streams in canvas apps; native ignores the hint |
| 110 | The web shell ships an inline SVG favicon | Keeps app consoles free of the generic `/favicon.ico` 404 without adding a binary asset |
| 111 | Example web tabs are named from the app shell via `document.title` | The generated shell ships one generic `<title>`; the native host has no document and skips the call |
| 112 | Spreadsheet text spills into empty neighbours on web only | Matches spreadsheet behaviour where the host can paint over static siblings; native has no `zIndex`, so it keeps clipping |
| 113 | Sorting shifts relative formula rows and keeps blank rows last | Moving a row without rewriting `=B2*C2` silently corrupts the sheet; `Number('')` made blank rows sort as zero |
| 114 | An empty calendar time becomes `All day` and sorts first | Avoids a second toggle while keeping timed events in order |
| 115 | `ToolbarButton`, `SmallCommand` and `BigCommand` accept getters for `active`/`disabled` | Components run once, so a value read at mount froze every toggle highlight |
| 116 | The slides show focuses its surface on mount and keeps slide reads in inner scopes | Without focus no key reaches the surface; reading `index()` during mount rebuilt it per arrow key |
| 117 | Chat transcript and Word page heights are measured on hosts with a DOM | Character-count estimates cut long messages and hid the page footer; the estimate remains the native fallback |
| 118 | Forms stack below 960 px; the Word navigation pane starts collapsed below 1000 px | Both panels are wider than an 800 px window and cannot shrink without clipping |
| 119 | Paint scales its canvas to the window and divides pointer coordinates by that scale | The 760 px surface cannot fit beside the brush panel at 800 px; the surface itself is unchanged |
| 120 | A failed submit moves focus to the first invalid field | The summary told the user something was wrong but not where |
| 121 | Weather errors render in a scoped `role="alert"` banner with Retry | The banner was read once at mount, so failures were invisible apart from the status line |
| 122 | Calendar month cells start at zero width and grow equally; below 1000 px they show dots instead of titles | A long event title was squeezing sibling day columns to 15 px, and a 40 px cell cannot render a time and a title legibly |
| 123 | The landing page is a blueprint sheet: prussian paper, white line ink, double keylines, dimension strings, no fills or shadows | The content is architectural — one source, two hosts — so the page is drawn like a system drawing rather than a feature stack; it also replaces the cobalt material the page had used |
| 124 | A Next.js reference in `site/landing-next/` is the design source; the Tardis page is a 1:1 port guarded by a pixel diff | A design is easier to settle in a real app framework, and a pixel diff makes “copy the UI exactly” checkable instead of a claim |
| 125 | Both landing builds share one stylesheet and one element structure, and every declaration is `!important` | The framework sets inline layout, line-height and white-space defaults on its nodes; a shared sheet that wins over them is what keeps the two renders identical |
| 126 | The web host forwards `href`/`target`/`rel` and renders `<a>` | The page needed real links; anchors are also focusable and announce as links without extra code |
| 127 | The host only cancels a wheel event when a scroll view consumed it | Cancelling every wheel froze any page taller than the window — the landing page and the docs site could not scroll at all |
| 128 | The landing and docs use Ultraviolet at night: violet-black ground, one violet in two strengths, lowercase display, pills and 10 px panels | Blueprint read as a drawing and Ink as a print spec; the product story wanted an app surface, dark, with a single hue |
| 129 | The landing carries a syntax-highlighted sample from a shared tokenizer | The first screen has to show the actual code; `site/landing/highlight.ts` feeds both the reference and the port so tokens cannot drift |
| 130 | Example links point at `github.com/.../tree/main/examples/<slug>` and docs links at `./docs/index.html#<slug>` | The site hosts no per-example pages, and a link to a page that does not exist is worse than a link to the source that does |
| 131 | `id` is forwarded like `href`, and markdown links render as anchors | `#examples` had no target and the docs' markdown links were plain text, which is why neither site's links worked |
| 132 | The parity check allows 0.01% of the frame, and always prints the count | Chrome shapes a text run split by a link separately on each side, so a few glyph edges differ by a fraction; a real porting error differs by thousands of pixels |
| 133 | The docs site shares the landing's tokens rather than keeping its own palette | Two surfaces of one product; the old docs palette was the last place the retired cobalt look survived |
| 134 | The docs article is rebuilt on every selection, and the shell is a 100vh frame with three scroll panes (sidebar, article, outline) | The article was read once at mount, so the sidebar only changed the hash; the panes now scroll independently and the page itself never does |
| 135 | Docs code fences are tokenised by language (ts/tsx, sh, plain) through the landing highlighter | Every fenced block looked the same and none of it was readable as code; one shared tokenizer keeps the palette honest |
| 136 | Contrast is checked by script, not by eye: every text node must reach 4.5:1 (3:1 large) | Two regressions came from the light theme leaving `#243049` inline code and a `#666` placeholder on the night ground |
| 137 | `tardis-ts build --pages <dir>` maps `<dir>/<route>/main.tsx` to `<out>/<route>/` | Next-style file routing without inventing a config file; the route name is the folder name and `index` is `/` |
| 138 | The example routes ship as separate documents under the landing | One bundle per app stays small and identical to the native entry, and every example keeps working exactly as the desktop build does |
| 139 | Display headings are sentence case, not the theme's lowercase | Lowercase read as a typography bug on a documentation-adjacent page; the material keeps its face and spacing without it |
| 140 | The office palette resolves to CSS variables on web, so a theme switch repaints without rebuilding the scene | Components run once and capture colours at construction; a CSS variable is the only value that can change under them. Native keeps the light palette because it has no cascade |
| 141 | Accent tints are mixed against the current surface with `color-mix` on web | Vendored light tints glare on a dark shell; one mix keeps every app legible in both modes |
| 142 | Pivot direction: a desktop runtime (Rust window + Node host) that renders HTML/CSS with Stylo, Taffy, Parley and Vello, instead of a framework with its own component model | The component model, compiler and styling system were costs with no payoff once the primitive layer is HTML/CSS; Blitz proves the stack is viable and Tauri leaves the no-webview slot open |
| 143 | The React binding targets DOM nodes through a reconciler, not custom primitives | Keeps the React and CSS ecosystem, which React Native's primitive model gives up; it is the whole reason the pivot is worth doing |
| 144 | Research and milestones for the pivot live in `docs/PIVOT.md`, with a stop rule | A beta dependency (Blitz) and a small market need a measured go/no-go, not enthusiasm |
| 145 | The pivot is accepted; PIVOT.md is the active product plan and the TSX framework is frozen | The repo has been executing the pivot for several commits and the handoff docs already treat it as current; leaving "proposal" made the plan ambiguous |
| 146 | Fixture acceptance runs at 1280x800, matching the Chrome oracle | Grid facts are recorded at 1280px; comparing at 800px required rescaling every number |
| 147 | The spike renders per-fixture page constants rather than parsing `fixtures/css/*.html` | Stylo (the cascade) is not fetchable and rcdom is not cached; the constants keep the layout/paint facts testable without pretending the CSS engine exists |
| 148 | Grid uses Taffy's `grid` feature (0.14.0), not a hand-written track sizer | The feature is already compiled by taffy's defaults and matches the 1280px Chrome cells and span exactly |
| 149 | Classed elements with text keep a box and carry the text as a child | Collapsing them to text leaves dropped padding, width and grid placement; cells, bars and the overlay need the box |
| 150 | Transforms are a 2D affine stack at paint; hit testing inverts it; glyphs are not rotated | Layout must stay untransformed, and the fixture only checks the rotated centre hit; rotating glyph bitmaps is not needed for M0 |
| 151 | Sticky clamps the top edge to the nearest scrollport and scroller content is clipped to its rect | Both sticky fixtures only assert `barTop = 0`; bottom clamping and nested scrollports can wait for M1 |
| 152 | Flex items in the spike set `flex_shrink: 0.0` | A 200px scroller was compressing fixed-height children, so overflow and sticky offsets measured against the wrong heights |
| 153 | The frozen TSX framework is moved to `archive/`, not deleted | The user asked for a graveyard rather than removal; history and working examples stay readable while the root becomes desktop-runtime-only |
| 154 | The root repo is desktop-only: old `src/test/examples/site/bench/bin`, old native crates, framework docs and workflows leave the build | A repo that builds two products keeps the dead one in every gate; `archive/` is excluded from CI and from workspace members |
| 155 | html5ever gets a small arena `TreeSink` instead of `markup5ever_rcdom` | rcdom is not in the offline registry; the arena is enough for tag/class/text and keeps the parse stage real |
| 156 | Element `QualName`s are leaked for the parser's lifetime | `ElemName<'a>` borrows the name and the arena sits behind a `RefCell`; one page is parsed per process, so the leak is bounded by a run |
| 157 | The M0 window is fixed 1280×800 through winit + softbuffer, no resize handling | The window proves presentation; responsive relayout belongs to M1, not the static spike |
| 158 | The root `package.json` has no dependencies and only spike/fixture commands | The framework's npm graph moved with the archive; the two Node scripts use built-ins and global Playwright |
| 159 | Text is Parley 0.14, rasterized with Swash 0.1 | Parley is the target text stack; Swash is the small outline rasterizer Parley leaves to the host, and it reuses the same bundled fonts |
| 160 | The Parley collection disables system fonts and maps `sans-serif` to bundled Liberation Sans | `FontContext::new()` scans system fonts (~45 MB / ~50 ms); the spike must stay deterministic and under the RSS budget |
| 161 | Parley line height is `FontSizeRelative(1.4)` and the fixture viewport stays 1280×800 | Chrome's fixture CSS is `14px/1.4`; this keeps grid row heights and all eight facts at 0.5 px |
| 162 | The primary M0 renderer uses `blitz-dom`/`blitz-html` as the Stylo/Taffy/Parley bridge | Raw Stylo needs a full TNode/TElement DOM implementation; Blitz already owns one and matches the real fixture boxes, so the runtime can spend its effort on the host instead of reimplementing the style engine |
| 163 | Paint starts on `anyrender_vello_cpu`; the GPU `anyrender_vello` backend is the next step | The CPU backend is Vello, needs no adapter, and renders the fixtures; the GPU surface can be added without changing the DOM/layout path |
| 164 | Taffy is pinned to `=0.16.0` with `default-features = false` in `blitz-spike` | Taffy 0.16.1's `float_layout` adds `float`/`clear` fields that `stylo_taffy 0.3-beta` does not initialise, so a normal `0.16` dependency breaks the build |
| 165 | Parley is 0.13 in both crates | `parley 0.14` pulls `icu_segmenter 2.4`; Blitz's 0.13 pulls 2.3, and Cargo cannot satisfy both semver-compatible ranges |
| 166 | Blitz sticky gets a local `apply_sticky` pass | Blitz maps `position: sticky` but paints in flow; shifting both layout copies by the top-inset delta makes both sticky fixtures and their pixels correct |
| 167 | The hand-built `dom-spike` stays as a reference and comparator | It is the minimal implementation that produced the original 8/8 facts and the rotate hit test; keeping it green guards the higher-level engine against regressions |
| 168 | Bundled fonts live in `native/assets/` shared by both crates | The full stack needs the same deterministic Fontique collection; a relative include across crates was fragile |
| 169 | Vello GPU is wired for headless images first (`VelloImageRenderer`) | Presentation needs a surface; headless rendering proves the GPU pipeline and lets the CPU window remain the fallback |
| 170 | GPU window presentation waits for DRI3; Xvfb cannot show it | The renderer initializes but presents black without DRI3, so a real desktop host is required for that smoke test |
| 171 | GPU RSS (136 MB with llvmpipe) is reported, not hidden | It is above the 60 MB gate; software Vulkan is not evidence for real hardware, and the next benchmark must measure both |
| 172 | The window resizes by updating the Blitz viewport and re-resolving, then reapplying sticky | `set_viewport` + `resolve` is the style/layout seam; the sticky patch must run again after every resolve |
| 173 | Wheel input scrolls the viewport; node-level scroll containers stay programmatic for now | It makes the sticky fixtures interactive in the window without inventing hit-test-to-scroll-container logic before M1 |
| 174 | The renderer lives in `blitz-spike`'s lib and the bin is a thin CLI | The napi addon and the window/PNG CLI must share one renderer; duplicating the Blitz setup would drift |
| 175 | The napi feature is optional and builds a cdylib copied to `node/tardis.node` | Android/CI and the normal Rust build should not link Node-API; the addon is a generated artifact, ignored by git |
| 176 | The napi surface is `renderHtml`/`renderHtmlGpu` returning PNG Buffers | It is the smallest useful Node seam and verifies HTML/CSS end to end before the React reconciler exists |
| 177 | The Node tests use `node:test` and assert the PNG IHDR size | No test runner dependency at the root; the viewport assertion catches dimension plumbing regressions |
| 178 | `NativeDocument` exposes numeric node handles and create/append/attribute/text/render methods | These are exactly the host-config seams a React reconciler needs; exposing them early makes the napi bridge testable before React exists |
| 179 | The DOM smoke test builds a div, sets its style/text and renders a PNG | It exercises the mutation path end to end without a PNG decoder; the PNG signature and dimensions are the observable contract |
| 180 | `@tardis/react` is a React 19 reconciler over `NativeDocument` | Keeps the target architecture (React + real DOM ops) while the native side owns CSS/layout/paint |
| 181 | Host instances are `{ doc, handle }` wrappers | React passes instances between append/remove/insert calls without a document argument; the wrapper carries the native document with the handle |
| 182 | Updates use `updateContainerSync` + `flushSyncWork` inside `flushSyncFromReconciler` | `updateContainer` alone scheduled work after `renderPng`, producing blank first frames; the sync path commits before the snapshot |
| 183 | Text updates use a text node plus `updateText` (not `setText`) | React reuses a text instance across renders; appending a new text node would duplicate content |
| 184 | Event props are accepted but not dispatched yet | The host config must not crash on `onClick`; dispatch needs Blitz hit testing and a pointer/keyboard loop, which is the next M1 slice |
| 185 | Click dispatch is `root.dispatchClick(x, y)` using Blitz hit testing and DOM parent bubbling | It exercises React `onClick`/state before the winit input loop exists; the window loop will call the same seam |
| 186 | `dispatchClick` resolves on `resetAfterCommit` (50 ms fallback) | React 19 commits state outside the event in a later task; snapshotting immediately produced stale frames |
| 187 | The click test uses a div, not a button | Blitz's button text layout did not reflect the text-node update; div text is the general path and is what the reconciler tests should guard |
| 188 | After M4 the project delivers a real example suite, a VS Code-like editor, a landing page and a docs site built with Tardis | The benchmark alone does not prove the runtime; the examples exercise real forms, focus, scroll, images and packaging, and the sites dogfood the public surface |
| 189 | The VS Code-like example replaces the Electron shell but keeps the web/React editor UI | The point of the runtime is Electron's developer experience with a smaller footprint; rewriting the editor itself would test a different product |
| 190 | The internal React benchmark is separate from the Electron/Tauri benchmark | It measures the Tardis path (paint/update/RSS) and exposes the 60 MB risk before spending time on the external comparison |
| 191 | The benchmark reports full-render, paint-only and update+paint separately | A scroll frame is paint-only; collapsing the phases into one number would hide that paint meets 60 fps while full React updates do not |
| 192 | Scroll is a native `setViewportScroll` + resolve + repaint seam, exposed as `root.scroll(y)` | It is the frame path that matters for the 60 fps gate; measuring it separately shows 122 fps at 1k rows while full React updates remain slow |
| 193 | The 60 MB RSS gate is recorded as unreachable with the Node host, not silently relaxed | Node's empty RSS is 51 MB before the addon/doc; claiming under 60 MB would be false. The gate needs an explicit product decision (raise it or change the host) |
| 194 | Native interactivity uses `blitz-shell` with `VelloCpuWindowRenderer`, separate from the React napi host | It gives real pointer/keyboard/focus/scroll/IME and works on Xvfb without DRI3; the React bridge can reuse its event model later |
| 195 | The interactive page is a ninth fixture (`fixtures/css/interactive.html`), not one of the eight Chrome parity fixtures | It exercises forms and focus; it has no Chrome rect facts, so it must not dilute the 8/8 comparator |
| 196 | The React-native bridge will be a napi `NativeWindow` with a dedicated winit thread and command/event channels | It keeps one process and the npm host; the document stays on the window thread, Node uses stable u32 handles, and capture/poll provide deterministic tests |
| 197 | `NativeWindow` runs winit on a dedicated thread and uses `any_thread(true)` on Linux | It lets Node own the process and React remain synchronous while the window thread owns the !Send BaseDocument; macOS/Windows need a main-thread host later |
| 198 | Node uses stable u32 handles and a command channel, not NodeIds | The document never crosses the thread boundary; handle 1 is the body and Rust owns the u32→NodeId map |
| 199 | Click events are polled with `pollEvent()` and dispatched through the React host | It avoids JS callbacks from the winit thread and keeps the bridge testable; the real window loop calls `root.pollEvents()` |
| 200 | `NativeWindow` mixes no hand-built DOM with React in one document | A React mount plus existing manual nodes hit a Blitz paint assertion; the bridge is for React, `NativeDocument` is for manual DOM |
| 201 | Keyboard/IME events are converted to Blitz key/IME events on the window thread; input value changes are sent as `{type:"input",target,value}` | Blitz owns the text editor and caret; React only needs the new value for `onChange`, so the bridge forwards values instead of implementing editing twice |
| 202 | `NativeWindow` focuses the hit node on click and exposes `insertText` for deterministic tests | Blitz input focus is separate from React event dispatch; focusing the hit node makes native typing work, and commit-text gives the window test a display-independent path |
| 203 | The first M2 shell is `bin/tardis.mjs` + `mount()`, not a Vite scaffold yet | It runs a real React app in `NativeWindow`, polls events and supports screenshot smoke tests without adding a bundler dependency; Vite and `create-tardis-desktop` can layer on it |
| 204 | `tardis --dev` uses Vite's SSR loader for TSX and re-renders on change | Vite already transforms TSX and watches files; the runner only needs a component, not a browser bundle, and the NativeWindow stays the same |
| 205 | The first desktop benchmark measures Tardis alone (startup/RSS) before adding Electron/Tauri | The harness and shared 1k-row app are reusable; publishing a Tardis-only baseline is honest and avoids an unfair comparison with an unpackaged runner |
| 206 | The Electron comparison renders the same `app.mjs` through a Vite production bundle; Tardis imports the module directly | The app code is identical while each host uses its real module path; Tardis does not need a browser bundle and Electron does not run through the Tardis reconciler |
| 207 | The desktop benchmark reports summed PSS beside RSS and disables Electron GPU acceleration on Xvfb | Electron is multiprocess, so summed RSS double-counts shared pages; Xvfb has no usable GPU and Tardis's window path is CPU-only, so both sides are compared on the CPU |
| 208 | Tauri is benchmarked with Tauri 2.13, system WebKitGTK 2.54 and a snapshot from `with_webview` | Keeps the same Vite bundle and PNG/startup metric as Electron; embedding the assets matches a Tauri release build, and the webview snapshot avoids an external screen capture |
| 209 | The Tauri run disables WebKit compositing and DMABUF under Xvfb | The host has no DRI3, and Tardis's window path is CPU-only; disabling the unsupported GPU path lets the benchmark compare CPU rendering instead of failing at startup |
| 210 | All three hosts wait for 1,000 rows plus two animation frames before capture | Removes "process started" from the comparison and makes the first painted frame the common finish line; Tardis uses two 16 ms ticks because it has no rAF yet |
| 211 | Tardis apps are packaged as a tarball that runs on system Node, not a bundled Node binary | Keeps the artifact at 10.1 MB and matches Tauri's system-WebKit model; the tradeoff is a Node 20+ requirement, and a Node SEA build remains a later option |
| 212 | The scaffold uses `install-links=true` for the local runtime dependency | A symlinked file dependency resolves React from the runtime's `node_modules` and the app resolves its own copy, which breaks hooks; copying the package keeps one React instance |
| 213 | The packaged benchmark is a separate row from the source runner | Proves packaging adds no clear startup penalty on the unpacked dist; the AppImage mount adds about 83 ms and gives a real tarball size, instead of quoting the source tree as the distribution |
| 214 | AppImage is the first installable Tardis artifact | The host is Fedora with no `dpkg-deb`; AppImage is single-file, works without root, and lands at 10.2 MB, at the cost of a FUSE dependency and about 83 ms of mount overhead |
| 215 | Cold start is reported as cold app files via `posix_fadvise`, not a true boot | The host does not grant `drop_caches`; evicting only the app's files is measurable and clearly labelled as partial, instead of claiming a full cold boot we cannot run |
| 216 | The first M5 example is a dashboard, not the editor | It exercises flex/grid, cards, a data table, pills, scroll and controlled state in one screen, and gives the landing page a visual language before the editor needs selection and IME |
| 217 | The editor example defaults to a syntax-colored read-only view and swaps to a textarea on EDIT | Blitz textareas render from child text, not `value`, and selection/overlay alignment is not wired; the toggle gives a polished shell now and a real editable buffer without pretending to be Monaco |
| 218 | Liberation Mono is bundled and `monospace` is mapped to it | The editor needs aligned columns and deterministic output; relying on system monospace would break the no-system-font rule and the fixture determinism |
| 219 | The docs site is a single Tardis app with a static content model and local nav state | It dogfoods the runtime without adding a router or server, and the data-driven blocks keep the page content reviewable while the renderer's CSS support is still being widened |
| 220 | The landing page uses a CSS window mockup instead of screenshots | Images are not wired into the renderer yet, and a component mockup stays sharp at any size, is built from the same primitives the product claims, and keeps the capture self-contained |
| 221 | The editor reads and writes a sample workspace through Node `fs` | The app runs in the same process as the window, so local files need no server or IPC; `TARDIS_EDITOR_ROOT` can point elsewhere, and `--watch-ignore` keeps Vite from reloading the app when it saves a workspace file |
| 222 | The native window forwards modifiers and pointer down/move/up, enables winit IME, and uses `arboard` for copy/paste | Shift+arrows, Ctrl+A and mouse drags need the real modifier/pointer state that the bridge previously dropped; clipboard and IME cursor placement make selection usable instead of cosmetic |
| 223 | Editor file operations use inline forms and a small Explorer toolbar, not native dialogs | Tardis has no modal dialog API yet; inline forms keep create/rename/delete in the same window, testable through clicks, and avoid adding a dependency just for prompts |
| 224 | The Electron benchmark is forced onto X11 with the menu hidden | The first run silently used Wayland while claiming Xvfb; the X11 path restores a 1280×800 content capture and changes Electron's real numbers (450 ms / 225 MB PSS), so the old table was replaced |
| 225 | Typing latency is measured externally through XTEST and status-pixel polling (superseded by 228) | It uses the same clock and injection path for both hosts and includes display presentation; the ~4 ms harness floor means the 4.60 vs 4.61 ms result is a tie, not a win |
| 226 | Live redraws resolve layout, and keyboard/IME events schedule an input readback | The editor exposed native text changing while React state/status stayed stale; resolving before paint fixes text-node updates and the readback keeps controlled textareas consistent |
| 227 | Editor typing is reported Tardis-only at 9.96 ms (superseded by 232) | There is no Electron build of the editor in this tree; the generic textarea tie is the cross-host reference, and the editor metric samples the glyph rather than React status |
| 228 | The earlier 4.60 vs 4.61 ms typing tie is retired; the corrected result was 8.60 vs 4.68 ms (superseded by 240) | Redraws were painting without resolving pending layout, so the old status counter often skipped the React update; after resolving before paint, Tardis pays the real layout cost and Electron is about 1.8× faster |
| 229 | IME preedit/commit is verified synthetically; real IBus/XIM remains a host gap | The private-DBus IBus attempt could not map a window on the Xvfb display, while the synthetic preedit/commit test proves the native event path and repaint; claiming a real engine would be false |
| 230 | The system package is a Fedora RPM with `/opt/<app>` and a `nodejs >= 20` dependency | `rpmbuild` is available without root; the RPM is 8.1 MB, installs a desktop entry and launcher, and reuses the same dist tree as the tarball/AppImage. Debuginfo generation is disabled to keep the addon untouched |
| 231 | The editor UI is shared between Tardis and Electron through a backend interface | `ui.tsx` owns layout and state; Tardis supplies Node `fs`, Electron supplies synchronous IPC from a preload. This keeps the React UI identical while the shell and file bridge differ, which is the point of the parity demo |
| 232 | The editor parity demo shares `ui.tsx` and swaps only the workspace backend and renderer host | Tardis uses Node `fs` plus the native reconciler; Electron uses synchronous preload/IPC plus React DOM. Startup/memory favor Tardis, typing favors Electron, and the UI code is identical |
| 233 | The terminal example is a simulated shell, not a PTY | It exercises monospace text, colored spans, tabs, command state and theme switching without adding a native PTY dependency; the UI is honest about being a demo |
| 234 | The file manager reads a committed sample tree from real `fs`, not a mocked list | Real directory metadata exercises sizes, dates, nested breadcrumbs and selection without write access; a read-only demo avoids destructive file operations |
| 235 | The chat example keeps messages in React state only | It exercises conversation switching, unread badges, bubbles and a composer without inventing a server or persistence layer; the footer says no backend explicitly |
| 236 | Images load through a local `file://` NetProvider; gallery selection initially used the card title/note, not the image pixels (superseded by 237) | The provider makes real PNG/SVG rendering work without a browser; image nodes were not reliable click targets at first |
| 237 | Hit testing falls back to the smallest React handle rect when the layout hit test misses a replaced element | Image pixels were dead click targets; the smallest-rect fallback maps them to the image handle so its onClick and parent handlers work, without changing normal layout hits |
| 238 | Placeholders paint in a clipped Parley overlay after the Blitz scene, only while the editor is empty | Blitz has no placeholder pass; painting after the scene avoids patching the upstream DOM, and the clip keeps long placeholder text inside the control. Font size and padding are fixed at 13px/8px rather than read from CSS |
| 239 | Network images use one `NetProvider`: `file://` synchronously, `data:` in-process, HTTP(S) on a worker thread through ureq + native-tls; a winit `ShellProvider` requests a redraw when a resource arrives | Native-tls keeps the tarball at 10.9 MB (rustls added 1.2 MB and made Tardis larger than Tauri), while HTTP(S) off the render thread keeps the window responsive. The cost is a system OpenSSL 3 dependency, declared in the RPM and docs |
| 240 | Native input events wake JavaScript through a napi ThreadsafeFunction instead of waiting for the 16 ms poll timer | The poll was the largest controllable floor in the typing path. With the event push, generic typing latency fell from 8.60 to 6.99 ms; the 50 ms timer remains only as a close/safety fallback. |
| 241 | The Dioxus comparison uses Dioxus Native 0.8 alpha with `vello-cpu-softbuffer`, not the default WGPU renderer | It runs on the same Blitz 0.3 + Vello CPU stack as Tardis, so the 48 MB vs 122 MB and 4.2–5.5 ms vs 7.0 ms results isolate the Node/React host rather than a renderer difference. Dioxus Desktop/WebKit is a separate, still-open comparison |
| 242 | Track 3C compiles a React TSX subset to Rust code and a native `tardis-runtime` binary; no Node or JS engine is present at runtime | It is the only path that preserves React authoring while removing the 51 MB Node floor. The first slice covers one component, `useState`, JSX, setter events and `Array.from` lists; full React/npm compatibility is explicitly out of scope until the compiler grows |
