#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import React from 'react'
import { mount } from '../packages/react/index.mjs'

const args = process.argv.slice(2)
const valueFlags = new Set(['--width', '--height', '--screenshot', '--frames'])
const appPath = args.find(
  (arg, index) => !arg.startsWith('--') && !valueFlags.has(args[index - 1]),
)
if (!appPath) {
  console.error('usage: tardis <app.tsx|app.mjs> [--dev] [--width 1280] [--height 800] [--screenshot out.png] [--frames 5] [--watch-ignore dir]')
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
const dev = args.includes('--dev')
const watchIgnore = value('--watch-ignore', '')

let vite
let Component
if (dev) {
  const { createServer } = await import('vite')
  vite = await createServer({
    root: process.cwd(),
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  })
  const module = await vite.ssrLoadModule(path.resolve(appPath))
  Component = module.default ?? module.App
} else {
  const module = await import(pathToFileURL(path.resolve(appPath)).href)
  Component = module.default ?? module.App
}
if (typeof Component !== 'function') throw new Error(`${appPath} must export a React component as default or App`)

const app = mount(React.createElement(Component), {
  width,
  height,
  onClose: () => process.exit(0),
})

if (vite) {
  let queued = false
  vite.watcher.on('change', (file) => {
    if (watchIgnore && path.resolve(file).startsWith(path.resolve(watchIgnore))) return
    if (queued) return
    queued = true
    setTimeout(async () => {
      queued = false
      try {
        const module = await vite.ssrLoadModule(path.resolve(appPath))
        const Next = module.default ?? module.App
        if (typeof Next === 'function') app.root.render(React.createElement(Next))
      } catch (error) {
        console.error(error)
      }
    }, 50)
  })
}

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
