export const GITHUB = 'https://github.com/devansharora18/tardis-ts'
export const DOCS = './docs/index.html'
export const LICENSE = `${GITHUB}/blob/main/LICENSE`
export const HOW_IT_WORKS = './how-it-works/'
export const BENCHMARKS_PAGE = './benchmarks/'
export const STATUS_PAGE = './status/'
export const GET_STARTED = './get-started/'
export const FAQ_PAGE = './faq/'

export const QUICKSTART = `import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </main>
  )
}

render(<App />)`

export const HOSTS: Array<[string, string, string]> = [
  ['Native', 'Rust core: taffy layout, cosmic-text, tiny-skia, a real window', 'Linux, macOS, Windows'],
  ['Web', 'DOM host: divs, CSS flex, browser text', 'Any browser'],
  ['Server', 'StringHost: HTML with inline styles and ARIA', 'SSR and hydration'],
]

export const APPS: Array<{
  name: string
  slug: string
  note: string
  checks?: string
  report?: string
}> = [
  {
    name: 'Word',
    slug: 'word',
    note: 'Rich text on a native scene primitive. Styled runs, selection, undo and clipboard.',
    checks: '187 browser checks',
    report: 'docs/e2e/word.md',
  },
  {
    name: 'Sheet',
    slug: 'sheet',
    note: 'A 100,000-row spreadsheet at 60 fps.',
    checks: '307 browser checks',
    report: 'docs/e2e/spreadsheet.md',
  },
  {
    name: 'Paint',
    slug: 'paint',
    note: 'A 1920×1080 brush canvas with undo and PNG export.',
  },
  {
    name: 'Todo',
    slug: 'todo',
    note: 'Hooks, controlled input and filters.',
  },
]

export interface Benchmark {
  name: string
  tardis: string
  dioxus: string
  result: 'Tie' | 'Faster' | 'Slower'
  note: string
}

export const BENCHMARKS: Benchmark[] = [
  {
    name: '100k-row sheet',
    tardis: '60.2 fps',
    dioxus: '60.3 fps',
    result: 'Tie',
    note: 'Virtualized scrolling, Chrome 155 headless, 1000×800.',
  },
  {
    name: 'Native startup',
    tardis: '451 ms',
    dioxus: '625 ms',
    result: 'Faster',
    note: 'Process start to first changed pixel, Xvfb, three to five runs.',
  },
  {
    name: '10k mounted rows, web',
    tardis: '8.3 fps',
    dioxus: '12.3 fps',
    result: 'Slower',
    note: 'Every row updated each frame. 60 fps is the target; we lose this case.',
  },
]

export const BOX: Array<[string, string]> = [
  ['State', 'useState, useMemo, useEffect, useCallback, useRef. Or createSignal, createMemo, createEffect and batch.'],
  ['Input', 'TextField with selection, clipboard and IME. RichTextEditor for styled text.'],
  ['Forms', 'createForm handles values, touched, errors, async validation, submit and reset.'],
  ['Lists', 'VirtualList for large data. ScrollView with a draggable scrollbar.'],
  ['Data', 'createResource and createMutation handle loading, errors, refetch and abort. The last request wins.'],
  ['Routing', 'Router and Link with :param and * matching.'],
  ['Accessibility', 'ARIA lives in the scene. Semantic HTML on web, AccessKit on native.'],
  ['SSR', 'renderToString, renderDocument and hydrate. No DOM needed on the server.'],
]

export const GAPS: Array<[string, string, string]> = [
  ['Lists', 'No keyed reconciliation', 'Reordering can lose focus, caret, scroll and local state.'],
  ['Layout', 'No measurement feedback', 'ScrollView needs a content height. VirtualList needs a fixed row height.'],
  ['Text input', 'TextField has no pointer caret, undo or visual-line up/down', 'Click-to-place caret works in rich text only.'],
  ['Unicode', 'Partial grapheme, bidi and IME support', 'Complex scripts and right-to-left text will misbehave.'],
  ['Inline text', 'Mixed inline text wraps per span', '<p>Hello <strong>world</strong></p> wraps at the span edge.'],
  ['Layout features', 'Flexbox only', 'No grid, sticky, z-index, transforms, shadows or portals.'],
  ['Interaction', 'No animation, hover states, drag/drop or horizontal scroll', 'Wide tables and kanban boards clip on native.'],
  ['Dev loop', 'No HMR or source maps. Devtools are DOM-only.', 'Native apps restart on change.'],
  ['Platform', 'No file dialogs, menus, tray, notifications, multi-window or auto-update', 'Desktop integration is still manual.'],
  ['Rendering', 'wgpu presents CPU frames', 'No GPU raster yet.'],
  ['SSR', 'No streaming or data prefetch', 'Hydration is a verified remount.'],
  ['Mobile', 'Deferred', 'Not supported.'],
]

export const TESTS: string[] = [
  '262 tests in 53 files.',
  '34 Rust tests.',
  'Typecheck is clean for the framework and the apps.',
  'The landing page is screenshot-tested at 1440, 820 and 390 px and meets WCAG AA contrast.',
]

export const TOOLING: Array<[string, string]> = [
  ['tardis-ts create my-app', 'Pick a template: counter, form, 100k-row sheet.'],
  ['tardis-ts dev', 'Native restart loop or web reload.'],
  ['tardis-ts build --target web', 'Static web bundle.'],
  ['tardis-ts run', 'Open a native window.'],
  ['tardis-ts screenshot', 'Headless PNG of the native render.'],
]

export const FAQ: Array<[string, string]> = [
  ['Is it ready for production?', "No. It is pre-alpha. Use it to experiment and to give feedback."],
  ['Is this React?', "No. The hooks share names with React's, but components run once. State updates patch nodes; they do not re-run your function."],
  ['Is the native app a webview?', "No. The native build draws with its own Rust renderer and runs your code in QuickJS. There is no browser engine in the window. Word has a --webview fallback."],
  ['Can I use CSS?', 'Styles are typed objects that map to CSS on web and to taffy on native. className works on web only.'],
  ['Does it support mobile?', 'Not yet. Mobile is deferred.'],
  ['Is it accessible?', 'ARIA attributes live in the scene. The web host applies them to semantic elements, and native exports them through AccessKit. Native screen-reader testing is still in progress.'],
]

export const STEPS: Array<[string, string]> = [
  ['Create a project.', 'npx @devansharora18/tardis-ts@alpha create my-app\ncd my-app'],
  ['Pick a template.', 'counter, form or 100k-row sheet'],
  ['Run it natively.', 'tardis-ts dev'],
  ['Run it in the browser.', 'tardis-ts dev --target web'],
  ['Build.', 'tardis-ts build\ntardis-ts build --target web\ntardis-ts preview'],
]
