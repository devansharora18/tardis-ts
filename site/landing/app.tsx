import '@devansharora18/tardis-ts/web'
import { jsx, render, type SceneNode } from '@devansharora18/tardis-ts/scene'

// This page is a 1:1 port of site/landing-vite (Vite reference). Both pages
// share site/landing/landing.css and the same element structure, so the two
// renders are compared by scripts/e2e/parity.mjs. Keep them in step.

const GITHUB = 'https://github.com/devansharora18/tardis-ts'
const DOCS = './docs/index.html'

const SOURCE = `import '@devansharora18/tardis-ts/web'
import { createSignal, render }
  from '@devansharora18/tardis-ts/scene'

const [count, setCount] = createSignal(0)

function App() {
  return (
    <div style={{ padding: 32, gap: 12 }}>
      <h1>Same TSX. Two hosts.</h1>
      <p>Count: {count()}</p>
      <button onClick={() => setCount(n => n + 1)}>
        Increment
      </button>
    </div>
  )
}

render(() => <App />)`

const SHORT_SOURCE = `import '@…/tardis-ts/web'
import { render } from '…/scene'

const [n, setN] = createSignal(0)
render(() => <App n={n} />)`

const METRICS: Array<[string, string]> = [
  ['60.2 fps', '100k-row sheet vs Dioxus 60.3'],
  ['410 ms', 'editor startup vs Zed 624 ms'],
  ['45 MiB', 'editor RSS vs Zed 363 MiB'],
  ['16', 'examples, 15 on both hosts'],
]

const SPEC: Array<[string, string, string]> = [
  ['Scene', 'Retained tree of scene nodes; components run once and signals bind the updates.', 'no virtual DOM'],
  ['Native', 'taffy layout, cosmic-text shaping, tiny-skia raster, winit window.', 'softbuffer · wgpu'],
  ['Web', 'DOM adapter fed by the same patch stream, with semantic elements.', 'CSS flexbox'],
  ['Input', 'Pointer, keyboard traversal, text selection, IME preview and commit.', 'both hosts'],
  ['A11y', 'ARIA roles and attributes on the web; an AccessKit tree natively.', 'roles · values · actions'],
  ['Data', 'createForm, async validation, abortable resources and mutations.', 'no store library'],
  ['SSR', 'renderToString, renderDocument, structural hydration.', 'adopts server nodes'],
]

const EXAMPLES: Array<[string, string]> = [
  ['Tardis Code', 'VS Code-style editor'],
  ['Tardis Sheet', '100,000 × 10 spreadsheet'],
  ['Tardis Paint', 'PNG brush canvas'],
  ['Tardis Word', 'Page canvas + markdown'],
  ['Tardis Slides', 'Presentation mode'],
  ['Tardis Board', 'Planner-style kanban'],
  ['Tardis Calendar', 'Month view + events'],
  ['Tardis Weather', 'Live Open-Meteo API'],
  ['Tardis Chat', 'OpenAI-compatible API'],
  ['Tardis Contacts', 'CRUD + CSV export'],
  ['Tardis Photos', 'Filmstrip + zoom'],
  ['Tardis Calculator', 'Expression parser'],
  ['Tardis PDF', 'PDF.js · web only'],
  ['Tardis Forms', 'Validation + submits'],
  ['Tardis 10k', 'Virtualized list'],
  ['Tardis Counter', 'Minimal starter'],
]

function Nav(): SceneNode {
  return jsx(
    'header',
    { className: 'nav' },
    jsx('div', { className: 'wordmark' }, 'tardis-ts'),
    jsx(
      'nav',
      { className: 'nav-links' },
      jsx('a', { className: 'nav-link', href: DOCS }, 'Docs'),
      jsx('a', { className: 'nav-link', href: '#examples' }, 'Examples'),
      jsx('a', { className: 'nav-link', href: GITHUB }, 'GitHub')
    ),
    jsx('div', { className: 'nav-tag' }, 'v2.0 alpha')
  )
}

function Hero(): SceneNode {
  return jsx(
    'section',
    { className: 'hero' },
    jsx(
      'div',
      { className: 'hero-copy' },
      jsx('div', { className: 'eyebrow' }, 'TSX-native desktop + web'),
      jsx(
        'h1',
        { className: 'hero-title' },
        jsx('span', { className: 'hero-line' }, 'One TSX file.'),
        jsx('span', { className: 'hero-line' }, 'Two hosts.')
      ),
      jsx(
        'p',
        { className: 'hero-body' },
        'Signals, a Rust renderer, and a DOM host. No virtual DOM.'
      ),
      jsx(
        'div',
        { className: 'actions' },
        jsx(
          'a',
          { className: 'plate plate-primary', href: DOCS },
          jsx('span', {}, 'Read the docs'),
          jsx('span', { className: 'arrow' }, '→')
        ),
        jsx('a', { className: 'plate', href: GITHUB }, 'Star on GitHub')
      ),
      jsx(
        'div',
        { className: 'install' },
        jsx('span', { className: 'prompt' }, '$'),
        jsx('span', { className: 'cmd' }, 'npx @devansharora18/tardis-ts create')
      )
    ),
    jsx(
      'div',
      { className: 'drawing' },
      jsx(
        'div',
        { className: 'frame' },
        jsx(
          'div',
          { className: 'frame-in' },
          jsx(
            'div',
            { className: 'frame-head' },
            jsx('span', {}, 'examples/native-counter/app.tsx'),
            jsx('span', { className: 'rev' }, 'rev 02')
          ),
          jsx('div', { className: 'code code-long' }, SOURCE),
          jsx('div', { className: 'code code-short' }, SHORT_SOURCE),
          jsx(
            'div',
            { className: 'split' },
            jsx(
              'div',
              { className: 'host' },
              jsx('div', { className: 'host-label' }, 'Native'),
              jsx('div', { className: 'host-line' }, 'taffy · cosmic-text · tiny-skia')
            ),
            jsx(
              'div',
              { className: 'host' },
              jsx('div', { className: 'host-label' }, 'Web'),
              jsx('div', { className: 'host-line' }, 'DOM · semantic · CSS')
            )
          )
        )
      ),
      jsx(
        'div',
        { className: 'dim hero-dim' },
        jsx('span', { className: 'dim-label' }, 'one op stream / two hosts')
      )
    )
  )
}

function Metrics(): SceneNode {
  return jsx(
    'section',
    { className: 'metrics' },
    ...METRICS.map(([value, label]) =>
      jsx(
        'div',
        { className: 'metric' },
        jsx('div', { className: 'metric-value' }, value),
        jsx('div', { className: 'metric-label' }, label)
      )
    )
  )
}

function SectionHead(props: { index: string; title: string; note: string }): SceneNode {
  return jsx(
    'div',
    { className: 'section-head' },
    jsx('span', { className: 'section-index' }, props.index),
    jsx('h2', { className: 'section-title' }, props.title),
    jsx('span', { className: 'section-note' }, props.note)
  )
}

function Spec(): SceneNode {
  return jsx(
    'section',
    { className: 'section' },
    jsx(SectionHead, { index: '01', title: 'What ships', note: 'v2.0.0-alpha.0' }),
    ...SPEC.map(([area, what, note]) =>
      jsx(
        'div',
        { className: 'spec-row' },
        jsx('span', { className: 'spec-area' }, area),
        jsx('span', { className: 'spec-what' }, what),
        jsx('span', { className: 'spec-note' }, note)
      )
    )
  )
}

function ExampleColumn(props: { rows: Array<[string, string]>; offset: number }): SceneNode {
  return jsx(
    'div',
    { className: 'example-col' },
    ...props.rows.map(([name, what], index) =>
      jsx(
        'div',
        { className: 'example' },
        jsx(
          'span',
          { className: 'example-n' },
          String(props.offset + index + 1).padStart(2, '0')
        ),
        jsx('span', { className: 'example-name' }, name),
        jsx('span', { className: 'example-what' }, what)
      )
    )
  )
}

function Examples(): SceneNode {
  return jsx(
    'section',
    { className: 'section', id: 'examples' },
    jsx(SectionHead, { index: '02', title: 'Sixteen examples', note: '15 on native and web' }),
    jsx(
      'div',
      { className: 'examples' },
      jsx(ExampleColumn, { rows: EXAMPLES.slice(0, 8), offset: 0 }),
      jsx(ExampleColumn, { rows: EXAMPLES.slice(8), offset: 8 })
    )
  )
}

function Close(): SceneNode {
  return jsx(
    'section',
    { className: 'close' },
    jsx(
      'div',
      { className: 'close-frame' },
      jsx(
        'div',
        { className: 'close-inner' },
        jsx(
          'div',
          { className: 'close-copy' },
          jsx('div', { className: 'close-label' }, 'Start'),
          jsx(
            'div',
            { className: 'close-cmd' },
            jsx('span', {}, '$ '),
            'npx @devansharora18/tardis-ts create'
          )
        ),
        jsx(
          'div',
          { className: 'close-actions' },
          jsx(
            'a',
            { className: 'plate plate-primary', href: DOCS },
            jsx('span', {}, 'Read the docs'),
            jsx('span', { className: 'arrow' }, '→')
          ),
          jsx('a', { className: 'plate', href: GITHUB }, 'Star on GitHub')
        )
      )
    ),
    jsx(
      'div',
      { className: 'dim close-dim' },
      jsx('span', { className: 'dim-label' }, 'install / dev / ship')
    )
  )
}

function Foot(): SceneNode {
  return jsx(
    'footer',
    { className: 'foot' },
    jsx('span', {}, 'MIT · v2.0.0-alpha.0'),
    jsx('span', {}, 'github.com/devansharora18/tardis-ts')
  )
}

function App(): SceneNode {
  return jsx(
    'div',
    { className: 'bp' },
    jsx(
      'div',
      { className: 'sheet' },
      jsx(Nav, {}),
      jsx(Hero, {}),
      jsx(Metrics, {}),
      jsx(Spec, {}),
      jsx(Examples, {}),
      jsx(Close, {}),
      jsx(Foot, {})
    )
  )
}

render(() => jsx(App))
