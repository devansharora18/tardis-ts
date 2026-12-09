# API reference

All runtime imports come from `@devansharora18/tardis-ts/scene` unless noted.
The package is TSX-native: components run once and bind to a retained scene tree.

## Hooks

| API | Contract |
|---|---|
| `useState(initial)` | `[value, setValue]`; value is callable and coerces to its current value; JSX unwraps it |
| `useMemo(fn)` | derived getter; signals read inside `fn` are tracked |
| `useEffect(fn, deps?)` | runs after mount and when the getters in `deps` change; returns cleanup |
| `useCallback(fn, deps?)` | returns `fn`; components run once |
| `useRef(initial)` | mutable `{ current }` box without tracking |

`useEffect` dependency arrays take getters (`[count]`), not calls (`[count()]`).
Use JSX conditionals for reactive branches; an `if` in the component body runs
once.

## Reactivity

| API | Contract |
|---|---|
| `createSignal(value)` | `[get, set]`; setter accepts a value or `(previous) => next` |
| `createMemo(fn)` | cached derived value; recomputes when dependencies change |
| `createEffect(fn)` | runs after mount and when dependencies change; may return cleanup |
| `batch(fn)` | coalesces effects until `fn` returns |
| `untrack(fn)` | reads signals without subscribing |
| `createRoot(fn)` | creates an owner; `fn(dispose)` |
| `onCleanup(fn)` | registers cleanup with the current owner |
| `flushNow()` | synchronously flushes queued scene patches |

## Rendering

- `render(<App />) -> { root, dispose }`; a factory is also accepted
- `dynamic(factory)` — reactive region; return a node, array, string, or null
- `jsx(type, props, ...children)` — compiler target; components are functions
- `Fragment` — transparent grouping
- `setImagePixels(node, width, height, rgba)` — native hosts and web `canvas`
  nodes draw raw RGBA directly; returns `false` for web `<img>` nodes, where
  callers use a data URL
- `useViewport()` — `{ width, height }` getters updated by native resize and
  web `resize` events; use it for fill-mode layouts and canvas scaling
- `getNode(id)` — resolve a scene id from an event (for example a pointer
  target) to its `SceneNode`; walk `parent` to find the containing control

Styles are objects. Web-only `className` maps to the `class` attribute; native
ignores it. Events are `onClick`, `onDoubleClick`, `onPress`,
`onPointerDown/Move/Up`, `onKeyDown/Up`, `onTab`, `onWheel`, `onText`,
`onFocus`, `onBlur`. Double clicks are dispatched by the web host and by the
native window's mouse tracking.

## Components

### TextField

```ts
TextField({
  id?, value?, onChange?, placeholder?, ariaLabel?, width?, disabled?,
  multiline?, rows?, fontFamily?, fontWeight?, fontStyle?, textAlign?,
  tabInserts?, autoIndent?, wrap?,
  onCaretChange?, highlightLine?, lineStyle?, onKeyDown?, onTab?, onSubmit?,
  onBlur?, onFocus?
})
```

Controlled (`value` + `onChange`) or uncontrolled. Selection, Shift+movement,
Ctrl/Cmd+A/C/X/V, IME preview/commit, Alt+arrow word movement, Ctrl/Cmd+Home/End.
Enter submits single-line; multiline inserts a newline; Ctrl/Cmd+Enter submits.
`highlightLine` returns `{ start, end, color?, backgroundColor?, fontWeight? }[]`.

Theme props for light surfaces: `backgroundColor`, `color`, `placeholderColor`,
`selectionColor`, `caretColor`, `borderColor`, `borderWidth`, `borderRadius`,
`fontSize`, `lineHeight`, `padding`, `height`. The defaults preserve the
original dark field.

### RichTextEditor

```ts
RichTextEditor({
  runs, caret?, anchor?, focused?, onChange, onSelection?, onFocus?, onBlur?,
  onSplit?, onMerge?, onNavigate?, onCommand?, onUndo?, onRedo?, onTab?,
  multiline?, typingStyle?, style?, ariaLabel?, selectionColor?, caretColor?,
  tabIndex?, onNode?
})
```

Editable rich text over `RichRun[]` (`{ text, bold?, italic?, underline?,
family?, size?, color? }`). The native host shapes the whole run list as one
paragraph, maps pointer positions to UTF-16 offsets, and paints selection and
caret. `onChange(runs, caret, anchor)` receives run edits; `onSelection` keeps
the caller's cursor in sync. `onSplit`/`onMerge` let the parent split or join
blocks; `onCommand` receives `b`, `i`, or `u` from Ctrl/Cmd shortcuts.
`style` sets the paragraph font and width; `typingStyle` overrides the format
for new text.

The editor handles arrows, Home/End, Backspace/Delete, Enter, Ctrl/Cmd+A/Z/Y/
C/X/V, click/drag selection, double-click word selection, and IME commits.
Native limits: selection is per block, table cells are read-only, clipboard
text is plain, and IME preedit is not drawn. Web Word keeps using the
`contenteditable` editor.

Run helpers exported for block editors: `runsText`, `sliceRuns`, `insertText`,
`deleteRange`, `applyMark`, `styleAt`, `wordStart`, `wordEnd`.

### Checkbox, Select, RadioGroup

```ts
Checkbox({ checked, onChange?, label?, ariaLabel? })
Select({ value, options, onChange, placeholder?, ariaLabel?, width?, disabled? })
RadioGroup({ value, options, onChange, ariaLabel?, direction? })
```

Option shape: `{ value: string; label: string; disabled?: boolean }`.
Select supports click/Enter/Space, arrows, Home/End, Escape.
RadioGroup uses roving tab focus and skips disabled options.

### VirtualList and ScrollView

```ts
VirtualList({ items, rowHeight, height, renderRow, overscan?, scrollTop?, onScroll? })
ScrollView({ height, contentHeight, scrollTop?, onScroll?, showScrollbar?, children })
```

VirtualList mounts visible rows plus overscan. ScrollView clips and offsets an
absolute inner view; `contentHeight` is explicit; the thumb is draggable.

### Dialog and Boundary

```ts
Dialog({ open, onClose, title?, width?, children })
Boundary({ content, fallback?, onError?, onReset? })
```

Dialog traps Tab, closes on Escape, and restores focus. Boundary catches render
errors and errors from effects created inside its content.

## Forms and data

`createForm(options)` returns `values`, `errors`, `touched`, `submitting`,
`submitted`, `submitError`, `setValue`, `blur`, `submit`, `reset`, `field(key)`.

Options: `initial`, `validate`, `validateAsync`, `onSubmit`, `onSubmitError`.
`FormField({ label, error?, hint?, children })` renders label/control/error/hint.

`createResource(fetcher, { initial? })` returns `data`, `error`, `loading`,
`refetch`, `dispose`. The fetcher receives an `AbortSignal`; the previous request
is aborted on refetch and dispose; stale responses are ignored.

`createMutation(fn, { onSuccess?, onError?, initial? })` returns `data`, `error`,
`loading`, `mutate`, `reset`, `dispose`. The latest call wins.

## Routing

`createRouter({ initial?, history?, scrollRestoration? })` returns `path`,
`previous`, `navigate`, `back`, `forward`, `dispose`.

`Router({ router, routes, fallback?, guards?, lazy?, loading?, error? })`:
- `guards[pattern]({ to, from, params })` returns `boolean` or a redirect path.
- `lazy[pattern]()` returns a renderer; resolved once and cached.
- `loading`/`error` render lazy states.
`Link({ router, to, children, style })` renders a focusable link.
`matchPath(pattern, path)` supports `:param` and `*`.

## SSR

From `@devansharora18/tardis-ts/ssr`:

- `renderToString(factory)` — DOM-free string host.
- `renderDocument(body, { title?, head?, script? })` — full HTML document.
- `hydrate(factory, container, { onMismatch? })` — structural adoption of
  `[data-tardis-ts]` nodes, id remap, in-place patch, stale-node pruning.

Hydration is not streaming and does not prefetch data.

## Devtools

`installDevtools({ container?, startOpen? })` from
`@devansharora18/tardis-ts/devtools` shows the scene tree and patch frames.

## Native host

- `tardis-ts-native --bundle app.js --width 800 --height 600 --scale 2`
- `--backend softbuffer|wgpu`, `--headless`, `--out`, `--dump`, `--click`,
  `--wheel`
- Native `fetch` and `localStorage` shims are available in QuickJS.
- AccessKit exports roles, names, values, bounds, focus, and actions.

## CLI

- `create [dir]` — interactive scaffolder.
- `init [dir]` — starter in an existing directory.
- `build [entry] --target native|web --out --minify --css --title`
- `run [entry] --width --height --scale --backend`
- `dev [entry] --target --port --css`
- `screenshot [entry] --out --dump --scale`
- `preview --dir --port`

## Limits

Pointer caret placement, keyed reconciliation, streaming SSR, GPU geometry,
native file dialogs, animations, and mobile are not implemented. See `TODO.md`.
