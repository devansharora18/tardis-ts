import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { test } from 'node:test'

const require = createRequire(import.meta.url)
const addon = require('../tardis.node')

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

test('renderHtml returns a PNG', () => {
  const png = addon.renderHtml(
    '<style>body{margin:0}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px}.cell{background:#eee;padding:12px}</style><div class="grid"><div class="cell">A</div><div class="cell">B</div><div class="cell">C</div></div>',
    1280,
    800,
  )
  assert.ok(Buffer.isBuffer(png))
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.ok(png.length > 1000)
})

test('renderHtml honors the viewport size', () => {
  const png = addon.renderHtml('<body style="margin:0;background:#fff">x</body>', 320, 200)
  assert.ok(Buffer.isBuffer(png))
  // PNG IHDR width/height are big-endian at bytes 16..24.
  assert.equal(png.readUInt32BE(16), 320)
  assert.equal(png.readUInt32BE(20), 200)
})

test('NativeDocument builds a DOM and renders it', () => {
  const doc = new addon.NativeDocument('<style>body{margin:0;background:#fff}</style>', 320, 200)
  const body = doc.body()
  const div = doc.createElement('div')
  doc.setAttribute(div, 'style', 'width:100px;height:60px;background:#ff0000')
  doc.setText(div, 'hello')
  doc.appendChild(body, div)
  const png = doc.renderPng()
  assert.ok(Buffer.isBuffer(png))
  assert.ok(png.subarray(0, 8).equals(PNG_SIGNATURE))
  assert.equal(png.readUInt32BE(16), 320)
  assert.equal(png.readUInt32BE(20), 200)
})
