import assert from 'node:assert/strict'
import { test } from 'node:test'
import React from 'react'
import { createRequire } from 'node:module'
import { createRoot, renderToBuffer } from '../../packages/react/index.mjs'

const require = createRequire(import.meta.url)
const { NativeDocument } = require('../tardis.node')
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const h = React.createElement

test('React renders a component to a PNG', () => {
  const element = h(
    'div',
    { style: { width: 120, height: 80, background: '#a78bfa' } },
    h('h1', { style: { margin: 0, fontSize: 20 } }, 'Tardis React'),
  )
  const png = renderToBuffer(element, { width: 320, height: 200 })
  assert.ok(Buffer.isBuffer(png))
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 320)
  assert.equal(png.readUInt32BE(20), 200)
})

test('React updates commit new text and props', () => {
  const doc = new NativeDocument('<style>body{margin:0;background:#fff}</style>', 240, 120)
  const root = createRoot(doc)
  root.render(h('div', { style: { color: '#1a1a19' } }, 'one'))
  const first = doc.renderPng()
  root.render(h('div', { style: { color: '#1a1a19' } }, 'two'))
  const second = doc.renderPng()
  assert.ok(first.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.ok(second.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.ok(!first.equals(second), 'the update should repaint the text')
})

test('React state updates from a click repaint', async () => {
  const doc = new NativeDocument('<style>body{margin:0;background:#fff}</style>', 240, 120)
  const root = createRoot(doc)
  const App = () => {
    const [count, setCount] = React.useState(0)
    return h(
      'div',
      { onClick: () => setCount((value) => value + 1), style: { width: 120, height: 60, fontSize: 20, background: '#eee' } },
      `count ${count}`,
    )
  }
  root.render(h(App))
  const first = doc.renderPng()
  assert.equal(await root.dispatchClick(30, 20), true)
  const second = doc.renderPng()
  assert.ok(!first.equals(second), 'the click should update the button text')
})

test('root scroll repaints a tall document', () => {
  const doc = new NativeDocument('<style>body{margin:0;background:#fff;font-size:20px}</style>', 240, 120)
  const root = createRoot(doc)
  root.render(h('div', null, Array.from({ length: 20 }, (_, index) => h('div', { key: index, style: { height: 40 } }, `row ${index}`))))
  const first = doc.renderPng()
  const second = root.scroll(200)
  assert.ok(first.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.ok(second.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.ok(!first.equals(second), 'scrolling should move the content')
})
