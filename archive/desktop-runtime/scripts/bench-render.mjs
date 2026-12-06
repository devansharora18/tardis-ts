// Headless React render benchmark. This is not the Electron/Tauri comparison
// yet; it measures Tardis's own React -> Blitz -> Vello CPU path in three
// phases: full render, paint-only, and React update + paint.
//
// Usage: node scripts/bench-render.mjs [rows]
import React from 'react'
import { createRoot } from '../packages/react/index.mjs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { NativeDocument } = require('../node/tardis.node')
const rows = Number(process.argv[2] ?? 1000)
const h = React.createElement

function app(offset = 0) {
  return h(
    'div',
    { style: { font: '14px/1.4 sans-serif', margin: 0, padding: 0 } },
    Array.from({ length: rows }, (_, index) =>
      h(
        'div',
        {
          key: index,
          style: {
            height: 24,
            padding: '0 8px',
            background: index % 2 ? '#f4f4f2' : '#ffffff',
            color: '#1a1a19',
          },
        },
        `row ${index + offset}`,
      ),
    ),
  )
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return Number(sorted[Math.floor(sorted.length / 2)].toFixed(2))
}

function measure(fn, count = 5) {
  fn()
  const samples = []
  for (let index = 0; index < count; index += 1) {
    const start = performance.now()
    fn()
    samples.push(performance.now() - start)
  }
  return { samples_ms: samples.map((value) => Number(value.toFixed(2))), median_ms: median(samples) }
}

const doc = new NativeDocument('<style>body{margin:0;background:#fff}</style>', 1280, 800)
const root = createRoot(doc)

const full = measure(() => {
  root.render(app())
  return doc.renderPng()
}, 3)
const paint = measure(() => doc.renderPng())
const scroll = measure(() => {
  doc.setViewportScroll(400)
  return doc.renderPng()
})
const update = measure(() => {
  root.render(app(1))
  return doc.renderPng()
}, 3)

console.log(
  JSON.stringify(
    {
      rows,
      full_render_ms: full.median_ms,
      paint_only_ms: paint.median_ms,
      scroll_ms: scroll.median_ms,
      react_update_plus_paint_ms: update.median_ms,
      full_fps_equivalent: Number((1000 / full.median_ms).toFixed(1)),
      paint_fps_equivalent: Number((1000 / paint.median_ms).toFixed(1)),
      scroll_fps_equivalent: Number((1000 / scroll.median_ms).toFixed(1)),
      rss_mb: Number((process.memoryUsage().rss / 1024 / 1024).toFixed(1)),
      samples: { full: full.samples_ms, paint: paint.samples_ms, scroll: scroll.samples_ms, update: update.samples_ms },
    },
    null,
    2,
  ),
)
