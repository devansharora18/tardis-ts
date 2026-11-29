import '../../landing/landing.css'

type Attrs = Record<string, string>

function el(tag: string, attrs: Attrs = {}, children: Array<Node | string> = []): HTMLElement {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value)
  for (const child of children) {
    node.append(typeof child === 'string' ? document.createTextNode(child) : child)
  }
  return node
}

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

function nav(): HTMLElement {
  return el('header', { class: 'nav' }, [
    el('div', { class: 'wordmark' }, ['tardis-ts']),
    el('nav', { class: 'nav-links' }, [
      el('a', { class: 'nav-link', href: DOCS }, ['Docs']),
      el('a', { class: 'nav-link', href: '#examples' }, ['Examples']),
      el('a', { class: 'nav-link', href: GITHUB }, ['GitHub']),
    ]),
    el('div', { class: 'nav-tag' }, ['v2.0 alpha']),
  ])
}

function hero(): HTMLElement {
  return el('section', { class: 'hero' }, [
    el('div', { class: 'hero-copy' }, [
      el('div', { class: 'eyebrow' }, ['TSX-native desktop + web']),
      el('h1', { class: 'hero-title' }, [
        el('span', { class: 'hero-line' }, ['One TSX file.']),
        el('span', { class: 'hero-line' }, ['Two hosts.']),
      ]),
      el('p', { class: 'hero-body' }, [
        'Signals, a Rust renderer, and a DOM host. No virtual DOM.',
      ]),
      el('div', { class: 'actions' }, [
        el('a', { class: 'plate plate-primary', href: DOCS }, [
          el('span', {}, ['Read the docs']),
          el('span', { class: 'arrow' }, ['→']),
        ]),
        el('a', { class: 'plate', href: GITHUB }, ['Star on GitHub']),
      ]),
      el('div', { class: 'install' }, [
        el('span', { class: 'prompt' }, ['$']),
        el('span', { class: 'cmd' }, ['npx @devansharora18/tardis-ts create']),
      ]),
    ]),
    el('div', { class: 'drawing' }, [
      el('div', { class: 'frame' }, [
        el('div', { class: 'frame-in' }, [
          el('div', { class: 'frame-head' }, [
            el('span', {}, ['examples/native-counter/app.tsx']),
            el('span', { class: 'rev' }, ['rev 02']),
          ]),
          el('div', { class: 'code code-long' }, [SOURCE]),
          el('div', { class: 'code code-short' }, [SHORT_SOURCE]),
          el('div', { class: 'split' }, [
            el('div', { class: 'host' }, [
              el('div', { class: 'host-label' }, ['Native']),
              el('div', { class: 'host-line' }, ['taffy · cosmic-text · tiny-skia']),
            ]),
            el('div', { class: 'host' }, [
              el('div', { class: 'host-label' }, ['Web']),
              el('div', { class: 'host-line' }, ['DOM · semantic · CSS']),
            ]),
          ]),
        ]),
      ]),
      el('div', { class: 'dim hero-dim' }, [
        el('span', { class: 'dim-label' }, ['one op stream / two hosts']),
      ]),
    ]),
  ])
}

function metrics(): HTMLElement {
  return el(
    'section',
    { class: 'metrics' },
    METRICS.map(([value, label]) =>
      el('div', { class: 'metric' }, [
        el('div', { class: 'metric-value' }, [value]),
        el('div', { class: 'metric-label' }, [label]),
      ])
    )
  )
}

function head(index: string, title: string, note: string): HTMLElement {
  return el('div', { class: 'section-head' }, [
    el('span', { class: 'section-index' }, [index]),
    el('h2', { class: 'section-title' }, [title]),
    el('span', { class: 'section-note' }, [note]),
  ])
}

function spec(): HTMLElement {
  return el('section', { class: 'section' }, [
    head('01', 'What ships', 'v2.0.0-alpha.0'),
    ...SPEC.map(([area, what, note]) =>
      el('div', { class: 'spec-row' }, [
        el('span', { class: 'spec-area' }, [area]),
        el('span', { class: 'spec-what' }, [what]),
        el('span', { class: 'spec-note' }, [note]),
      ])
    ),
  ])
}

function examples(): HTMLElement {
  const left = EXAMPLES.slice(0, 8)
  const right = EXAMPLES.slice(8)
  const column = (rows: Array<[string, string]>, offset: number): HTMLElement =>
    el(
      'div',
      { class: 'example-col' },
      rows.map(([name, what], index) =>
        el('div', { class: 'example' }, [
          el('span', { class: 'example-n' }, [String(offset + index + 1).padStart(2, '0')]),
          el('span', { class: 'example-name' }, [name]),
          el('span', { class: 'example-what' }, [what]),
        ])
      )
    )
  return el('section', { class: 'section', id: 'examples' }, [
    head('02', 'Sixteen examples', '15 on native and web'),
    el('div', { class: 'examples' }, [column(left, 0), column(right, 8)]),
  ])
}

function close(): HTMLElement {
  return el('section', { class: 'close' }, [
    el('div', { class: 'close-frame' }, [
      el('div', { class: 'close-inner' }, [
        el('div', { class: 'close-copy' }, [
          el('div', { class: 'close-label' }, ['Start']),
          el('div', { class: 'close-cmd' }, [el('span', {}, ['$ ']), 'npx @devansharora18/tardis-ts create']),
        ]),
        el('div', { class: 'close-actions' }, [
          el('a', { class: 'plate plate-primary', href: DOCS }, [
            el('span', {}, ['Read the docs']),
            el('span', { class: 'arrow' }, ['→']),
          ]),
          el('a', { class: 'plate', href: GITHUB }, ['Star on GitHub']),
        ]),
      ]),
    ]),
    el('div', { class: 'dim close-dim' }, [
      el('span', { class: 'dim-label' }, ['install / dev / ship']),
    ]),
  ])
}

function footer(): HTMLElement {
  return el('footer', { class: 'foot' }, [
    el('span', {}, ['MIT · v2.0.0-alpha.0']),
    el('span', {}, ['github.com/devansharora18/tardis-ts']),
  ])
}

const app = document.getElementById('app')!
app.append(el('div', { class: 'bp' }, [
  el('div', { class: 'sheet' }, [nav(), hero(), metrics(), spec(), examples(), close(), footer()]),
]))
