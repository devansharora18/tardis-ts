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
  ['4', 'flagship apps, one TSX codebase'],
  ['2', 'targets: native and web'],
  ['100k', 'rows in the sheet'],
  ['60.2 fps', '100k-row sheet, tied with Dioxus'],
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
  ['Native startup', '451 ms', 'Dioxus 625 ms', 'faster'],
  ['10k mounted rows (web)', '8.3 fps', 'Dioxus 60 fps', 'loss'],
]

export const EXAMPLES: Array<[string, string, string]> = [
  ['Tardis Word', 'Native rich-text editor', 'word'],
  ['Tardis Sheet', '100,000-row spreadsheet', 'sheet'],
  ['Tardis Paint', '1920×1080 canvas', 'paint'],
  ['Tardis Todo', 'Hooks + controlled input', 'todo'],
]

export const DOCS_LINKS: Array<[string, string]> = [
  ['Quick start', 'readme'],
  ['TSX guide', 'tsx'],
  ['API reference', 'api'],
  ['Examples catalog', 'examples'],
  ['Benchmarks', 'benchmarks'],
  ['Native architecture', 'native-architecture'],
]
