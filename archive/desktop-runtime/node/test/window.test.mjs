import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import React from 'react'
import { createRoot } from '../../packages/react/index.mjs'

const require = createRequire(import.meta.url)
const { NativeWindow } = require('../tardis.node')
const hasDisplay = Boolean(process.env.DISPLAY)
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

// winit allows one event loop per process, so this test keeps one window and
// renders React through the command bridge. Mixing a hand-built DOM and React
// in the same document hits a Blitz paint assertion; the bridge is for React.
test('React renders, captures and clicks in a NativeWindow', { skip: !hasDisplay }, async () => {
  const win = new NativeWindow(320, 200)
  const root = createRoot(win)
  let wakeCount = 0
  win.setEventCallback(() => {
    wakeCount += 1
  })
  const h = React.createElement
  const App = () => {
    const [count, setCount] = React.useState(0)
    return h(
      'div',
      {
        onClick: () => setCount((value) => value + 1),
        style: { width: 200, height: 100, background: '#a78bfa', fontSize: 20 },
      },
      h('span', null, `count ${count}`),
    )
  }
  root.render(h(App))
  const first = win.renderPng()
  assert.ok(first.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(first.readUInt32BE(16), 320)
  assert.equal(first.readUInt32BE(20), 200)
  win.dispatchClick(50, 40)
  let clicked = 0
  for (let attempt = 0; attempt < 20 && clicked === 0; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 10))
    clicked = root.pollEvents()
  }
  assert.equal(clicked, 1)
  await new Promise((resolve) => setTimeout(resolve, 50))
  const second = win.renderPng()
  assert.ok(!first.equals(second), 'the click should repaint the native window')

  const Input = () => {
    const [value, setValue] = React.useState('')
    return h('input', {
      value,
      onChange: (event) => setValue(event.target.value),
      style: { width: 240, height: 40, fontSize: 20 },
    })
  }
  root.render(h(Input))
  const beforeTyping = win.renderPng()
  win.dispatchClick(50, 20)
  root.pollEvents()
  const wakesBeforeTyping = wakeCount
  win.insertText('hello')
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.ok(wakeCount > wakesBeforeTyping, 'native input should wake JS without polling')
  assert.ok(root.pollEvents() > 0, 'typing should emit an input event')
  const afterTyping = win.renderPng()
  assert.ok(!beforeTyping.equals(afterTyping), 'typing should repaint the input')

  globalThis.__areaChanged = false
  const Area = () => {
    const [value, setValue] = React.useState('line one\nline two')
    return h(
      'textarea',
      {
        onChange: (event) => {
          globalThis.__areaChanged = true
          setValue(event.target.value)
        },
        style: { width: 240, height: 80, fontSize: 16 },
      },
      value,
    )
  }
  root.render(h(Area))
  const beforeArea = win.renderPng()
  win.dispatchClick(20, 20)
  root.pollEvents()
  win.insertText('X')
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.ok(root.pollEvents() > 0, 'typing should emit an input event from a textarea')
  assert.equal(globalThis.__areaChanged, true, 'textarea onChange should update React state')
  const afterArea = win.renderPng()
  assert.ok(!beforeArea.equals(afterArea), 'typing should repaint the textarea')

  const Selectable = () => {
    const [value, setValue] = React.useState('hello')
    return h('input', {
      value,
      onChange: (event) => setValue(event.target.value),
      style: { width: 240, height: 40, fontSize: 20 },
    })
  }
  root.render(h(Selectable))
  win.dispatchClick(20, 20)
  root.pollEvents()
  win.dispatchKey('a', true, false)
  await new Promise((resolve) => setTimeout(resolve, 30))
  win.insertText('X')
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.ok(root.pollEvents() > 0, 'select-all then typing should emit an input event')
  assert.equal(win.focusedText(), 'X', 'Ctrl+A should select the input text before typing')

  const ShiftSelectable = () => {
    const [value, setValue] = React.useState('hello')
    return h('input', {
      value,
      onChange: (event) => setValue(event.target.value),
      style: { width: 240, height: 40, fontSize: 20 },
    })
  }
  root.render(h(ShiftSelectable))
  win.dispatchClick(20, 20)
  root.pollEvents()
  win.dispatchKey('End', false, false)
  win.dispatchKey('ArrowLeft', false, true)
  await new Promise((resolve) => setTimeout(resolve, 30))
  win.insertText('X')
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.equal(win.focusedText(), 'hellX', 'Shift+ArrowLeft should select one character before typing')

  globalThis.__keyArea = ''
  const KeyArea = () => {
    const [value, setValue] = React.useState('abc')
    return h(
      'textarea',
      {
        value,
        onChange: (event) => {
          globalThis.__keyArea = event.target.value
          setValue(event.target.value)
        },
        style: { width: 240, height: 80, fontSize: 16 },
      },
      value,
    )
  }
  root.render(h(KeyArea))
  win.dispatchClick(20, 20)
  root.pollEvents()
  win.dispatchKey('a', false, false)
  await new Promise((resolve) => setTimeout(resolve, 80))
  const keyEvents = root.pollEvents()
  assert.ok(keyEvents > 0, 'a real key event should emit an input event from a textarea')
  assert.equal(globalThis.__keyArea, 'aabc', 'the key event should update React state')

  const ClipboardInput = () => {
    const [value, setValue] = React.useState('hello')
    return h('input', {
      value,
      onChange: (event) => setValue(event.target.value),
      style: { width: 240, height: 40, fontSize: 20 },
    })
  }
  root.render(h(ClipboardInput))
  win.dispatchClick(20, 20)
  root.pollEvents()
  win.dispatchKey('a', true, false)
  win.dispatchKey('c', true, false)
  await new Promise((resolve) => setTimeout(resolve, 30))
  win.insertText('X')
  await new Promise((resolve) => setTimeout(resolve, 50))
  win.dispatchKey('a', true, false)
  win.dispatchKey('v', true, false)
  await new Promise((resolve) => setTimeout(resolve, 80))
  assert.equal(win.focusedText(), 'hello', 'Ctrl+C then Ctrl+V should round-trip the selected text')

  const ImeInput = () => {
    const [value, setValue] = React.useState('')
    return h('input', {
      value,
      onChange: (event) => setValue(event.target.value),
      style: { width: 240, height: 40, fontSize: 20 },
    })
  }
  root.render(h(ImeInput))
  win.dispatchClick(20, 20)
  root.pollEvents()
  const beforePreedit = win.renderPng()
  win.imePreedit('に')
  await new Promise((resolve) => setTimeout(resolve, 50))
  const duringPreedit = win.renderPng()
  assert.ok(!beforePreedit.equals(duringPreedit), 'IME preedit should repaint the input')
  win.insertText('に')
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.ok(root.pollEvents() > 0, 'IME commit should emit an input event')
  assert.equal(win.focusedText(), 'に', 'IME commit should replace the preedit')

  let imageClicks = 0
  const ImageApp = () =>
    h('img', {
      src: new URL('../../fixtures/images/red.png', import.meta.url).href,
      onClick: () => { imageClicks += 1 },
      style: { width: 200, height: 100 },
    })
  root.render(h(ImageApp))
  await new Promise((resolve) => setTimeout(resolve, 50))
  win.dispatchClick(50, 50)
  await new Promise((resolve) => setTimeout(resolve, 50))
  root.pollEvents()
  assert.equal(imageClicks, 1, 'clicking image pixels should reach the React img handler')

  const dashboard = readFileSync(new URL('../../docs/screenshots/dashboard.png', import.meta.url))
  const server = http.createServer((_request, response) => {
    response.writeHead(200, {
      'content-type': 'image/png',
      'content-length': dashboard.length,
      connection: 'close',
    })
    response.end(dashboard)
  })
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address()
    const NetworkImage = () =>
      h('img', {
        src: `http://127.0.0.1:${port}/dashboard.png`,
        style: { width: 300, height: 180 },
      })
    root.render(h(NetworkImage))
    const deadline = Date.now() + 5000
    let png
    do {
      await new Promise((resolve) => setTimeout(resolve, 50))
      png = win.renderPng()
    } while (png.length < 10000 && Date.now() < deadline)
    assert.ok(png.length >= 10000, `network image capture was ${png.length} bytes`)
    assert.equal(png.readUInt32BE(16), 320)
    assert.equal(png.readUInt32BE(20), 200)
  } finally {
    server.close()
  }
  win.close()
})
