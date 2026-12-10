# Documentation plan

Date: 2026-12-10. Version: 2.0.0-alpha.0.

This file is the checklist for the documentation work. Every item comes from source,
tests, or a snippet that was run. The docs do not promise a feature listed as missing
in `docs/AUDIT.md`.

## 1. Public export inventory

Root `@devansharora18/tardis-ts` re-exports `/scene`. Root and `/scene` therefore share
one inventory. `has tests` means a test file references the symbol directly or through
its public component. “Indirect” means the behaviour is covered by render or host tests.

### @devansharora18/tardis-ts and /scene

| Name | Kind | Signature | Source | Tests |
|---|---|---|---|---|
| `jsx` | function | `jsx(type, props?, ...children)` | `src/scene/jsx.ts` | yes |
| `dynamic` | function | `dynamic(fn: () => unknown): DynamicValue` | `src/scene/jsx.ts` | yes |
| `Fragment` | const | `unique symbol` | `src/scene/jsx.ts` | indirect |
| `VirtualList` | component | `VirtualList<T>(props: VirtualListProps<T>): SceneNode` | `src/scene/virtual.ts` | yes |
| `VirtualListProps` | interface | `items, rowHeight, height, renderRow, overscan?, scrollTop?, onScroll?` | `src/scene/virtual.ts` | yes |
| `ScrollView` | component | `ScrollView(props: ScrollViewProps): SceneNode` | `src/scene/scroll.ts` | yes |
| `ScrollViewProps` | interface | `height, contentHeight, scrollTop?, onScroll?, showScrollbar?, children?` | `src/scene/scroll.ts` | yes |
| `Boundary` | component | `Boundary(props: BoundaryProps): DynamicValue` | `src/scene/boundary.ts` | yes |
| `BoundaryProps` | interface | `content, fallback?, onError?, onReset?` | `src/scene/boundary.ts` | yes |
| `TextField` | component | `TextField(props: TextFieldProps): SceneNode` | `src/scene/input.ts` | yes |
| `RichTextEditor` | component | `RichTextEditor(props: RichTextEditorProps): SceneNode` | `src/scene/rich.ts` | indirect |
| `RichTextEditorProps` | interface | `runs, caret?, anchor?, focused?, onChange, …` | `src/scene/rich.ts` | indirect |
| `applyMark` | function | `applyMark(runs, start, end, patch): RichRun[]` | `src/scene/rich.ts` | indirect |
| `deleteRange` | function | `deleteRange(runs, start, end): RichRun[]` | `src/scene/rich.ts` | indirect |
| `insertText` | function | `insertText(runs, start, end, text, style?): RichRun[]` | `src/scene/rich.ts` | indirect |
| `runsText` | function | `runsText(runs): string` | `src/scene/rich.ts` | indirect |
| `sliceRuns` | function | `sliceRuns(runs, start, end): RichRun[]` | `src/scene/rich.ts` | indirect |
| `styleAt` | function | `styleAt(runs, offset): Partial<RichRun>` | `src/scene/rich.ts` | indirect |
| `wordEnd` | function | `wordEnd(text, offset): number` | `src/scene/rich.ts` | indirect |
| `wordRangeAt` | function | `wordRangeAt(text, offset): [number, number]` | `src/scene/rich.ts` | indirect |
| `wordStart` | function | `wordStart(text, offset): number` | `src/scene/rich.ts` | indirect |
| `Select` | component | `Select(props: SelectProps): SceneNode` | `src/scene/select.ts` | yes |
| `SelectOption` | interface | `value, label, disabled?` | `src/scene/select.ts` | yes |
| `SelectProps` | interface | `value, options, onChange, placeholder?, ariaLabel?, width?, disabled?` | `src/scene/select.ts` | yes |
| `RadioGroup` | component | `RadioGroup(props: RadioGroupProps): SceneNode` | `src/scene/radio.ts` | yes |
| `RadioOption` | interface | `value, label, disabled?` | `src/scene/radio.ts` | yes |
| `RadioGroupProps` | interface | `value, options, onChange, ariaLabel?, direction?` | `src/scene/radio.ts` | yes |
| `Dialog` | component | `Dialog(props: DialogProps): SceneNode` | `src/scene/dialog.ts` | yes |
| `DialogProps` | interface | `open, onClose, title?, width?, children?` | `src/scene/dialog.ts` | yes |
| `Checkbox` | component | `Checkbox(props: CheckboxProps): SceneNode` | `src/scene/checkbox.ts` | yes |
| `CheckboxProps` | interface | `checked, onChange?, label?, ariaLabel?` | `src/scene/checkbox.ts` | yes |
| `createForm` | function | `createForm<T>(options: FormOptions<T>): Form<T>` | `src/scene/form.ts` | yes |
| `FormField` | component | `FormField(props: FormFieldProps): SceneNode` | `src/scene/form.ts` | yes |
| `Form` | interface | `values, errors, touched, submitting, submitted, submitError, setValue, blur, submit, reset, field` | `src/scene/form.ts` | yes |
| `FormErrors` | type | `Partial<Record<keyof T, string>>` | `src/scene/form.ts` | yes |
| `FormFieldBinding` | interface | `value, onChange, onBlur, error` | `src/scene/form.ts` | yes |
| `FormFieldProps` | interface | `label, error?, hint?, children?` | `src/scene/form.ts` | yes |
| `FormOptions` | interface | `initial, validate?, validateAsync?, onSubmit?, onSubmitError?` | `src/scene/form.ts` | yes |
| `createResource` | function | `createResource<T>(fetcher, options?): Resource<T>` | `src/scene/resource.ts` | yes |
| `Resource` | interface | `data, error, loading, refetch, dispose` | `src/scene/resource.ts` | yes |
| `createMutation` | function | `createMutation<TInput, TOutput>(run, options?): Mutation<TInput, TOutput>` | `src/scene/mutation.ts` | yes |
| `Mutation` | interface | `data, error, loading, mutate, reset, dispose` | `src/scene/mutation.ts` | yes |
| `MutationOptions` | interface | `onSuccess?, onError?, initial?` | `src/scene/mutation.ts` | yes |
| `writeClipboard` | function | `writeClipboard(text: string): void` | `src/scene/clipboard.ts` | yes |
| `readClipboard` | function | `readClipboard(): string` | `src/scene/clipboard.ts` | indirect |
| `pasteClipboard` | function | `pasteClipboard(apply: (text: string) => void): void` | `src/scene/clipboard.ts` | indirect |
| `createRouter` | function | `createRouter(options?): Router` | `src/scene/router.ts` | yes |
| `matchPath` | function | `matchPath(pattern, path): RouteParams \| null` | `src/scene/router.ts` | yes |
| `Router` | component | `Router(props: RouterProps): DynamicValue` | `src/scene/router.ts` | yes |
| `Link` | component | `Link(props: LinkProps): SceneNode` | `src/scene/router.ts` | yes |
| `RouterInstance` | type | `Router` alias | `src/scene/router.ts` | yes |
| `RouterOptions` | interface | `initial?, history?, scrollRestoration?` | `src/scene/router.ts` | yes |
| `RouterProps` | interface | `router, routes, fallback?, guards?, lazy?, loading?, error?` | `src/scene/router.ts` | yes |
| `RouteParams` | type | `Record<string, string>` | `src/scene/router.ts` | yes |
| `RouteRenderer` | type | `(params: RouteParams) => SceneNode` | `src/scene/router.ts` | yes |
| `RouteTable` | type | `Record<string, RouteRenderer>` | `src/scene/router.ts` | yes |
| `LinkProps` | interface | `router, to, children?, style?` | `src/scene/router.ts` | yes |
| `render` | function | `render(input): RenderHandle` | `src/scene/render.ts` | yes |
| `dispatchEvent` | function | `dispatchEvent(event: SceneEvent): void` | `src/scene/render.ts` | yes |
| `focusNode` | function | `focusNode(id: number \| null): void` | `src/scene/render.ts` | yes |
| `focusNext` | function | `focusNext(direction: 1 \| -1): void` | `src/scene/render.ts` | no |
| `getFocusedNode` | function | `getFocusedNode(): number \| null` | `src/scene/render.ts` | yes |
| `setFocusTrap` | function | `setFocusTrap(id: number \| null): void` | `src/scene/render.ts` | no |
| `flushNow` | function | `flushNow(): void` | `src/scene/tree.ts` | yes |
| `getNode` | function | `getNode(id: number): SceneNode \| undefined` | `src/scene/tree.ts` | no |
| `useState` | hook | `useState<T>(initial): [StateValue<T>, Setter<T>]` | `src/scene/hooks.ts` | yes |
| `useMemo` | hook | `useMemo<T>(factory, deps?): StateValue<T>` | `src/scene/hooks.ts` | yes |
| `useEffect` | hook | `useEffect(effect, deps?): void` | `src/scene/hooks.ts` | yes |
| `useCallback` | hook | `useCallback<T>(callback, deps?): T` | `src/scene/hooks.ts` | no |
| `useRef` | hook | `useRef<T>(initial): { current: T }` | `src/scene/hooks.ts` | yes |
| `StateGetter` | interface | `(): T; get(); peek(); valueOf(); toString()` | `src/scene/hooks.ts` | yes |
| `StateValue` | type | `T & StateGetter<T>` | `src/scene/hooks.ts` | yes |
| `createSignal` | function | `createSignal<T>(initial): [getter, setter]` | `src/scene/signals.ts` | yes |
| `createMemo` | function | `createMemo<T>(fn): () => T` | `src/scene/signals.ts` | yes |
| `createEffect` | function | `createEffect(fn): () => void` | `src/scene/signals.ts` | yes |
| `createRoot` | function | `createRoot<T>(fn): T` | `src/scene/signals.ts` | yes |
| `createOwner` | function | `createOwner(): Owner` | `src/scene/signals.ts` | indirect |
| `disposeOwner` | function | `disposeOwner(owner): void` | `src/scene/signals.ts` | indirect |
| `onCleanup` | function | `onCleanup(fn): void` | `src/scene/signals.ts` | yes |
| `batch` | function | `batch(fn): void` | `src/scene/signals.ts` | yes |
| `untrack` | function | `untrack<T>(fn): T` | `src/scene/signals.ts` | yes |
| `signal` | function | `signal<T>(initial): Signal<T>` | `src/scene/signals.ts` | yes |
| `computed` | function | `computed<T>(fn): Computed<T>` | `src/scene/signals.ts` | yes |
| `effect` | function | `effect(fn): () => void` | `src/scene/signals.ts` | yes |
| `watch` | function | `watch(source, cb, opts?): () => void` | `src/scene/signals.ts` | no |
| `isSignal` | function | `isSignal(v): boolean` | `src/scene/signals.ts` | no |
| `markSignal` | function | `markSignal(value): T` | `src/scene/signals.ts` | no |
| `setImagePixels` | function | `setImagePixels(node, width, height, pixels): boolean` | `src/scene/image.ts` | yes |
| `useViewport` | hook | `useViewport(): { width, height }` | `src/scene/viewport.ts` | yes |
| `setViewport` | function | `setViewport(width, height): void` | `src/scene/viewport.ts` | yes |
| `SceneNode` | interface | retained node shape | `src/scene/types.ts` | yes |
| `SceneEvent` | interface | pointer, key, text, focus, resize, frame event shape | `src/scene/types.ts` | yes |
| `NodeKind` | type | `view \| text \| richText \| image \| scroll \| fragment` | `src/scene/types.ts` | yes |
| `HostOp` | type | host operation union | `src/scene/types.ts` | yes |
| `Patch` | interface | `{ v: 0, frame, ops }` | `src/scene/types.ts` | yes |
| `Style` | type | `Record<string, unknown>` | `src/scene/types.ts` | yes |
| `DynamicValue` | interface | `{ __tardisTsDynamic, fn }` | `src/scene/types.ts` | yes |
| `RichRun` | interface | `text, bold?, italic?, underline?, family?, size?, color?` | `src/scene/types.ts` | yes |
| `RichSelection` | interface | `anchor, caret, focused, selectionColor?, caretColor?` | `src/scene/types.ts` | yes |
| `RenderHandle` | interface | `{ root, dispose() }` | `src/scene/render.ts` | yes |

### @devansharora18/tardis-ts/web

| Name | Kind | Signature | Source | Tests |
|---|---|---|---|---|
| `WebHost` | class | `new WebHost(options?: WebHostOptions)` | `src/web/dom.ts` | yes |
| `WebHostOptions` | interface | `container?, force?, background?, color?, adopt?` | `src/web/dom.ts` | yes |
| `createWebHost` | function | `createWebHost(options?): WebHost` | `src/web/dom.ts` | yes |
| `installWebHost` | function | `installWebHost(options?): WebHost \| null` | `src/web/dom.ts` | indirect |
| `getWebHost` | function | `getWebHost(): WebHost \| null` | `src/web/dom.ts` | indirect |

### @devansharora18/tardis-ts/ssr

| Name | Kind | Signature | Source | Tests |
|---|---|---|---|---|
| `renderToString` | function | `renderToString(factory): string` | `src/ssr/render.ts` | yes |
| `renderDocument` | function | `renderDocument(bodyHtml, options?): string` | `src/ssr/render.ts` | yes |
| `DocumentOptions` | interface | `title?, head?, script?` | `src/ssr/render.ts` | yes |
| `StringHost` | class | `new StringHost()`; `flush(json)`; `html()` | `src/ssr/string-host.ts` | yes |
| `hydrate` | function | `hydrate(factory, container, options?): HydratedApp` | `src/ssr/hydrate.ts` | yes |
| `HydratedApp` | interface | `root: HTMLElement; dispose()` | `src/ssr/hydrate.ts` | yes |
| `HydrateOptions` | interface | `onMismatch?` | `src/ssr/hydrate.ts` | yes |

### @devansharora18/tardis-ts/compiler

| Name | Kind | Signature | Source | Tests |
|---|---|---|---|---|
| `compileTsx` | function | `compileTsx(source, fileName?): TsxCompileResult` | `src/compiler/tsx.ts` | yes |
| `cleanJsxText` | function | `cleanJsxText(raw): string` | `src/compiler/tsx.ts` | yes |
| `TsxCompileResult` | interface | `{ code, diagnostics }` | `src/compiler/tsx.ts` | yes |
| `bundleApp` | function | `bundleApp(options): Promise<BundleResult>` | `src/compiler/bundle.ts` | yes |
| `resolveRuntimeEntry` | function | `resolveRuntimeEntry(): string` | `src/compiler/bundle.ts` | indirect |
| `tsxPlugin` | function | `tsxPlugin(): Plugin` | `src/compiler/bundle.ts` | yes |
| `BundleOptions` | interface | `entry, outfile, minify?, sourcemap?, target?, runtime?, webRuntime?, title?, css?` | `src/compiler/bundle.ts` | yes |
| `BundleResult` | interface | `{ outfile, bytes, shell? }` | `src/compiler/bundle.ts` | yes |
| `BundleTarget` | type | `'native' \| 'web'` | `src/compiler/bundle.ts` | yes |

### CLI

The CLI is the `tardis-ts` binary. It is not a TypeScript module export.

| Command | Flags | Defaults | Source |
|---|---|---|---|
| `create [dir]` | `--platform`, `--styling`, `--template`, `--pm`, `--install`, `--git`, `--yes`, `--force` | interactive; `tardis-app`; both/platform prompt | `src/cli/program.ts` |
| `create-tardis-app` | forwards `create` flags | npm initializer; `latest` | `create-tardis-app/index.js` |
| `init [dir]` | same scaffold flags | current directory | `src/cli/program.ts` |
| `build [entry]` | `--target`, `--out`, `--minify`, `--css`, `--title`, `--pages` | `native`, `dist/app.js` | `src/cli/program.ts` |
| `run [entry]` | `--width`, `--height`, `--scale`, `--backend`, `--webview`, `--native`, `--port` | `softbuffer`; app config | `src/cli/program.ts` |
| `screenshot [entry]` | `-o/--out`, `--dump`, `--width`, `--height`, `--scale` | `screenshot.png`, 800×600 | `src/cli/program.ts` |
| `dev [entry]` | `--target`, `--width`, `--height`, `--port`, `--webview`, `--native` | `native` | `src/cli/program.ts` |
| `preview` | `--dir`, `--port` | `dist/web`, 4173 | `src/cli/program.ts` |

## 2. Built-in components

| Component | Props | Notes |
|---|---|---|
| `TextField` | `id?, value?, defaultValue?, onChange?, placeholder?, ariaLabel?, width?, disabled?, multiline?, rows?, fontFamily?, fontWeight?, fontStyle?, textAlign?, tabInserts?, autoIndent?, wrap?, onCaretChange?, highlightLine?, lineStyle?, onKeyDown?, onTab?, onSubmit?, onBlur?, onFocus?, …theme props` | Controlled with `value` or uncontrolled with `defaultValue`. |
| `RichTextEditor` | `runs, caret?, anchor?, focused?, onChange, onSelection?, onFocus?, onBlur?, onSplit?, onMerge?, onNavigate?, onCommand?, onUndo?, onRedo?, onTab?, onNode?, multiline?, typingStyle?, style?, ariaLabel?, selectionColor?, caretColor?, tabIndex?` | Runs are UTF-16 offsets. Native and web differ. |
| `Checkbox` | `checked, onChange?, label?, ariaLabel?` | `checked` is a getter or value. |
| `Select` | `value, options, onChange, placeholder?, ariaLabel?, width?, disabled?` | Options: `{ value, label, disabled? }`. |
| `RadioGroup` | `value, options, onChange, ariaLabel?, direction?` | Roving focus. |
| `VirtualList` | `items, rowHeight, height, renderRow, overscan?, scrollTop?, onScroll?` | Fixed row height. |
| `ScrollView` | `height, contentHeight, scrollTop?, onScroll?, showScrollbar?, children?` | Explicit content height. |
| `Dialog` | `open, onClose, title?, width?, children?` | Traps Tab, closes on Escape, restores focus. |
| `Boundary` | `content, fallback?, onError?, onReset?` | Catches render and effect errors. |
| `FormField` | `label, error?, hint?, children?` | Label, control, error or hint. |
| `Router` | `router, routes, fallback?, guards?, lazy?, loading?, error?` | Route table and guards. |
| `Link` | `router, to, children?, style?` | Calls `router.navigate`. |

## 3. Style properties

| Property | Web mapping | Native mapping |
|---|---|---|
| `width height minWidth maxWidth minHeight maxHeight` | CSS with px | taffy size |
| `padding*`, `margin*` | CSS with px | taffy edges |
| `flexDirection` | CSS | taffy row/column and reverse |
| `justifyContent` | CSS | taffy start/end/center/space-between/around/evenly |
| `alignItems`, `alignSelf` | CSS | taffy stretch/start/end/center/baseline |
| `gap` | CSS gap | taffy gap |
| `flexGrow`, `flexShrink`, `flexBasis`, `flexWrap` | CSS | taffy |
| `position`, `top`, `right`, `bottom`, `left` | CSS | taffy inset; `relative` and `absolute` |
| `backgroundColor`, `color`, `borderColor` | CSS color | tiny-skia color |
| `borderRadius`, `borderWidth` | CSS | tiny-skia rounded rect |
| `borderStyle` | CSS | ignored |
| `opacity` | CSS | paint opacity |
| `overflow` | CSS; `hidden`, `scroll`, `auto` | clip; no scrolling |
| `display` | CSS; `none` removes layout | removes layout |
| `zIndex` | CSS | ignored |
| `fontSize`, `fontWeight`, `fontStyle`, `fontFamily`, `lineHeight`, `color`, `textAlign` | CSS | cosmic-text |
| `whiteSpace` | CSS; `normal`, `nowrap` | cosmic-text |
| `textOverflow` | CSS; `clip`, `ellipsis` | tiny-skia; first line ellipsis |
| `overflowWrap` | CSS | ignored |
| `touchAction`, `userSelect`, `pointerEvents` | CSS | `pointerEvents` affects hit test; others ignored |

Web-only: `zIndex`, `borderStyle`, `overflowWrap`, `touchAction`, `userSelect`, `className`.

## 4. CLI errors and warnings

| String | Source | When |
|---|---|---|
| `tardis-ts: entry not found: …` | `src/compiler/bundle.ts` | `bundleApp` entry is missing. |
| `tardis-ts: scene runtime not found…` | `src/compiler/bundle.ts` | Package is not built and no env override. |
| `tardis-ts: web host not found…` | `src/compiler/bundle.ts` | Web runtime is missing. |
| `No app entry found…` | `src/cli/lib/native.ts` | No `app.tsx`, `src/app.tsx`, `index.tsx`, `src/index.tsx`. |
| `Entry not found: …` | `src/cli/lib/native.ts` | Explicit entry path is missing. |
| `Native runtime not found…` | `src/cli/lib/native.ts` | No platform binary and no cargo build. |
| `Native runtime exited with …` | `src/cli/commands/screenshot.ts` | Native screenshot process failed. |
| `No web build at …` | `src/cli/commands/preview.ts` | `tardis-ts preview` before a web build. |
| `cannot start the webview server…` | `src/cli/commands/dev.ts`, `run.ts` | Port in use. |
| `This native binary has no webview host…` | `src/cli/commands/dev.ts`, `run.ts` | `--webview` with a binary built without the feature. |
| `Directory is not empty: …` | `src/cli/commands/init.ts` | Scaffold target is occupied. |
| `unknown platform/styling/template/package manager` | `src/cli/program.ts` | Invalid scaffold flag. |
| `--target must be native or web…` | `src/cli/program.ts` | Invalid build target. |
| `--width/height/port must be a positive number` | `src/cli/program.ts` | Invalid numeric flag. |
| `tardis-ts: unknown element <…>` | `src/scene/jsx.ts` | JSX tag is outside the closed set. |
| `tardis-ts: component returned an unsupported value` | `src/scene/jsx.ts` | Component returned a non-scene value. |
| `tardis-ts: cannot mount value of type …` | `src/scene/mount.ts` | Dynamic region returned an unsupported value. |
| `tardis-ts: the web host needs a DOM` | `src/web/dom.ts` | Web host in QuickJS or Node. |
| `tardis-ts: devtools needs a DOM` | `src/devtools/index.ts` | Devtools in a non-DOM host. |
| `tardis-ts: hydrate needs a DOM…` | `src/ssr/hydrate.ts` | Hydrate on the server. |
| `tardis-ts: hydrate needs an HTMLElement container` | `src/ssr/hydrate.ts` | Wrong container type. |
| `[tardis] hydration content mismatch…` | `src/ssr/hydrate.ts` | Server and client text differ. |
| `tardis web: missing parent …` | `src/web/dom.ts` | Patch references a missing parent. |
| `tardis-ts: patch listener failed` | `src/scene/tree.ts` | A devtools listener threw. |

Native core style errors: `backgroundColor must be a string`, `invalid backgroundColor`,
`unknown flexDirection`, `unknown justifyContent`, `unknown alignItems`,
`unknown alignSelf`, `unknown flexWrap`, `unknown textAlign`, `unknown whiteSpace`,
`unknown textOverflow`, `unknown position` (`native/crates/core/src/scene.rs`).

## 5. Existing docs pages

| Page | Covers | Status |
|---|---|---|
| `README.md` | install, examples, architecture, limits | Current; update for new docs IA. |
| `docs/TSX.md` | hooks, signals, JSX, styles, events, text, SSR, testing | Partly stale: old event and text limits. |
| `docs/API.md` | hooks, components, forms, router, SSR, CLI, limits | Partly stale: some limits no longer true. |
| `docs/EXAMPLES.md` | four active apps, tests | Current after cleanup. |
| `docs/EDITORS.md` | old editor vs Zed | Historical; old editor moved. |
| `docs/SHEETS.md` | 100k sheet benchmark and design | Current benchmark source. |
| `docs/ELECTRON.md` | React/Electron comparison | Historical benchmark. |
| `docs/BENCHMARKS.md` | benchmark method and results | Current, including losses. |
| `docs/native/architecture.md` | layers, frame loop, repo layout | Current; layout section lists old paths. |
| `docs/native/protocol.md` | patch ops, event payloads, invariants | Current; missing newer ops (`a11y`, `focus`, `runs`, `selection`). |
| `docs/PACKAGING.md` | packages and signing | Current. |
| `docs/DECISIONS.md` | decision log | Historical. |
| `docs/PLAN.md` | original plan | Historical. |
| `docs/TODO.md` | host checks and backlog | Partly stale. |
| `docs/TODO-framework.md` | framework backlog | Partly stale. |
| `docs/RECON.md` | v2 recon | Historical. |
| `docs/AUDIT.md` | current gaps | Current source of truth. |
| `docs/UX-AUDIT.md` | example interaction fixes | Historical. |
| `docs/HANDOFF.md` | session state | Current but session-specific. |
| `docs/ROUTING.md` | routing | Current. |
| `docs/adr/*` | architecture decisions | Historical. |

## 6. Docs to write

Tree:

```
start/ install, first-app, project-layout
concepts/ mental-model, reactivity, rendering, styling, events-focus, hosts
guides/ forms, lists-large-data, routing, async-data, text-editing,
        accessibility, ssr-hydration, native-builds, testing-apps,
        coming-from-react, coming-from-solid
reference/ api/*, components/*, styles, cli, patch-protocol, errors
limits.md
recipes/ 15 complete apps
```

## 7. Audit gaps to document

From `docs/AUDIT.md`:

- Dynamic arrays rebuild; no keyed reconciliation. List-item state is lost on reorder.
- No layout measurement. `ScrollView` needs `contentHeight`. `VirtualList` needs fixed `rowHeight`.
- `TextField` has no pointer caret, undo/redo, or visual-line up/down. Rich text has pointer caret.
- Grapheme clusters are partial; bidi caret logic is LTR; rich editor ignores IME preedit.
- Mixed inline text wraps per span.
- Flexbox only. No grid, percentage units, sticky, z-index, transforms, shadows, portals.
- No animation scheduler, hover/focus-visible styles, pointer capture, context menu, drag/drop, gestures, horizontal scroll.
- No file dialogs, menus, tray, notifications, multi-window, deep links, auto-update.
- No HMR, source maps, native devtools, time travel, network panel.
- wgpu presents CPU frames; no GPU text or geometry.
- SSR is a verified remount, not node adoption; no streaming or data prefetch.
- Native text selection/caret is not exposed to AccessKit.
- No font loading contract; three bundled families on native.
- macOS/Windows GUI smoke and signing are host checks. Mobile is deferred.
