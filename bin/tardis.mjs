#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import React from 'react'
import { mount } from '../packages/react/index.mjs'

const args = process.argv.slice(2)
const appPath = args.find((arg) => !arg.startsWith('--'))
if (!appPath) {
  console.error('usage: tardis <app.mjs> [--width 1280] [--height 800] [--screenshot out.png] [--frames 5]')
  process.exit(1)
}
const value = (flag, fallback) => {
  const index = args.indexOf(flag)
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback
}
const width = Number(value('--width', '1280'))
const height = Number(value('--height', '800'))
const screenshot = value('--screenshot', '')
const frames = Number(value('--frames', '5'))

const module = await import(pathToFileURL(path.resolve(appPath)).href)
const Component = module.default ?? module.App
if (typeof Component !== 'function') throw new Error(`${appPath} must export a React component as default or App`)

const app = mount(React.createElement(Component), {
  width,
  height,
  onClose: () => process.exit(0),
})

if (screenshot) {
  let seen = 0
  const timer = setInterval(() => {
    app.root.pollEvents()
    if (++seen < frames) return
    clearInterval(timer)
    fs.writeFileSync(screenshot, app.capture())
    app.stop()
    process.exit(0)
  }, 16)
}
