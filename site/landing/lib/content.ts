export const GITHUB = 'https://github.com/devansharora18/tardis-ts'
export const DOCS = './docs/index.html'

export const QUICKSTART = `import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Same TSX. Two hosts.</h1>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>
        Increment
      </button>
    </main>
  )
}

render(<App />)`

export const COMMANDS: Array<[string, string]> = [
  ['npm install', 'Package and native runtime'],
  ['npm run dev', 'Native window'],
  ['npm run dev:web', 'Browser, same entry'],
]

export const METRICS: Array<[string, string]> = [
  ['4', 'apps on both hosts'],
  ['2', 'targets, one entry'],
  ['100k', 'rows in the sheet'],
  ['60.2', 'fps, 100k-row sheet'],
]

export const APPS: Array<{
  index: string
  mark: string
  name: string
  slug: string
  note: string
}> = [
  { index: '01', mark: 'W', name: 'Word', slug: 'word', note: 'Rich text, tables, native caret' },
  { index: '02', mark: 'S', name: 'Sheet', slug: 'sheet', note: '100,000 rows, formulas, virtualized' },
  { index: '03', mark: 'P', name: 'Paint', slug: 'paint', note: '1920×1080 canvas, brush engine, PNG' },
  { index: '04', mark: 'T', name: 'Todo', slug: 'todo', note: 'Hooks, controlled input, filters' },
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

export interface Benchmark {
  name: string
  tardis: string
  baseline: string
  verdict: 'tie' | 'faster' | 'loss'
  ratio: number
  baseRatio: number
}

export const BENCHMARKS: Benchmark[] = [
  {
    name: '100k-row sheet',
    tardis: '60.2 fps',
    baseline: '60.3 fps',
    verdict: 'tie',
    ratio: 100,
    baseRatio: 100,
  },
  {
    name: 'Native startup',
    tardis: '451 ms',
    baseline: '625 ms',
    verdict: 'faster',
    ratio: 72,
    baseRatio: 100,
  },
  {
    name: '10k mounted rows, web',
    tardis: '8.3 fps',
    baseline: '60 fps',
    verdict: 'loss',
    ratio: 14,
    baseRatio: 100,
  },
]

export const DOCS_LINKS: Array<[string, string]> = [
  ['Quick start', 'readme'],
  ['TSX guide', 'tsx'],
  ['API reference', 'api'],
  ['Examples catalog', 'examples'],
  ['Benchmarks', 'benchmarks'],
  ['Native architecture', 'native-architecture'],
]
