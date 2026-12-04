// Content shared by the Next.js reference (site/landing-next) and the Tardis TS
// port (site/landing/app.tsx). One source of copy keeps the two pages identical.

export const GITHUB = 'https://github.com/devansharora18/tardis-ts'
export const DOCS = './docs/index.html'

export const QUICKSTART = `import '@devansharora18/tardis-ts/web'
import { createSignal, render } from '@devansharora18/tardis-ts/scene'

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

export const COMMANDS = [
  ['npm install', 'Install the package and, on desktop, its platform runtime.'],
  ['npm run dev', 'Native window through the Rust renderer.'],
  ['npm run dev:web', 'The same entry in the browser through the DOM host.'],
]

export const METRICS: Array<[string, string]> = [
  ['60.2 fps', '100k-row sheet, against Dioxus 60.3'],
  ['410 ms', 'editor startup, against Zed 624 ms'],
  ['45 MiB', 'editor resident memory, against Zed 363 MiB'],
  ['16', 'examples, 15 of them on both hosts'],
]

export const LAYERS: Array<[string, string, string]> = [
  ['Scene', 'Retained node tree, one patch stream', 'The same tree, applied to the DOM'],
  ['Layout', 'taffy, flexbox subset', 'CSS flexbox'],
  ['Text', 'cosmic-text shaping and wrapping', 'Browser text, semantic elements'],
  ['Paint', 'tiny-skia raster, 1px clip epsilon', 'Native browser paint'],
  ['Input', 'winit pointer, keys, IME through QuickJS', 'Pointer, keyboard, IME events'],
  ['A11y', 'AccessKit roles, values, actions', 'ARIA roles and attributes'],
  ['Async', 'QuickJS job queue, ureq fetch', 'fetch, promises'],
]

export const BENCHMARKS: Array<[string, string, string, string]> = [
  ['100k-row sheet', '60.2 fps', 'Dioxus 60.3 fps', 'tie'],
  ['Editor startup', '410 ms', 'Zed 624 ms', 'faster'],
  ['Editor resident memory', '45 MiB', 'Zed 363 MiB', 'smaller'],
  ['10k mounted rows, stress', '8.3 fps', 'Dioxus 60 fps', 'loss'],
]

export const EXAMPLES: Array<[string, string, string]> = [
  ['Tardis Code', 'VS Code-style editor', 'code'],
  ['Tardis Sheet', '100,000 × 10 spreadsheet', 'sheet'],
  ['Tardis Paint', 'PNG brush canvas', 'paint'],
  ['Tardis Word', 'Page canvas + markdown', 'word'],
  ['Tardis Slides', 'Presentation mode', 'slides'],
  ['Tardis Board', 'Planner-style kanban', 'board'],
  ['Tardis Calendar', 'Month view + events', 'calendar'],
  ['Tardis Weather', 'Live Open-Meteo API', 'weather'],
  ['Tardis Chat', 'OpenAI-compatible API', 'chat'],
  ['Tardis Contacts', 'CRUD + CSV export', 'contacts'],
  ['Tardis Photos', 'Filmstrip + zoom', 'photos'],
  ['Tardis Calculator', 'Expression parser', 'calculator'],
  ['Tardis PDF', 'PDF.js, web only', 'pdf'],
  ['Tardis Forms', 'Validation + submits', 'forms'],
  ['Tardis 10k', 'Virtualized list', 'list'],
  ['Tardis Counter', 'Minimal starter', 'counter'],
  ['Tardis Starter', 'Multi-file structure', 'starter'],
]

export const DOCS_LINKS: Array<[string, string]> = [
  ['Quick start', 'readme'],
  ['TSX guide', 'tsx'],
  ['API reference', 'api'],
  ['Examples catalog', 'examples'],
  ['Benchmarks', 'benchmarks'],
  ['Native architecture', 'native-architecture'],
]
