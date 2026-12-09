// WCAG contrast check for the landing page and the docs site.
//
// Walks every element that draws text, works out the colour it is composited
// on, and reports anything under 4.5:1 (3:1 for large or bold text).
//
// Usage: node scripts/e2e/contrast.mjs <site-root> [path ...]
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? 'site/dist')
const paths = process.argv.slice(3)
const targets = paths.length ? paths : ['/', '/docs/']

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  const file = path.join(root, url.endsWith('/') ? `${url}index.html` : url)
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port

const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim()
const { chromium } = await import(path.join(globalRoot, 'omniroute/node_modules/playwright/index.mjs'))
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

let failures = 0
for (const target of targets) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  await page.goto(`http://127.0.0.1:${port}${target}`, { waitUntil: 'load' })
  await page.waitForTimeout(700)
  if (process.env.CONTRAST_THEME === 'light') {
    const toggle = page.getByRole('button', { name: 'Use light theme' })
    if ((await toggle.count()) > 0) {
      await toggle.click()
      await page.waitForTimeout(250)
    }
  }
  const report = await page.evaluate(() => {
    const parse = (value) => {
      const match = /rgba?\(([^)]+)\)/.exec(value)
      if (!match) return null
      const [r, g, b, a = 1] = match[1].split(',').map((part) => Number.parseFloat(part))
      return { r, g, b, a }
    }
    const over = (top, bottom) => ({
      r: top.r * top.a + bottom.r * (1 - top.a),
      g: top.g * top.a + bottom.g * (1 - top.a),
      b: top.b * top.a + bottom.b * (1 - top.a),
      a: 1,
    })
    const luminance = ({ r, g, b }) => {
      const channel = (value) => {
        const v = value / 255
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
    }
    const ratio = (a, b) => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (hi + 0.05) / (lo + 0.05)
    }
    const background = (element) => {
      let node = element
      let colour = { r: 255, g: 255, b: 255, a: 1 }
      const stack = []
      while (node) {
        const parsed = parse(getComputedStyle(node).backgroundColor)
        if (parsed && parsed.a > 0) stack.push(parsed)
        node = node.parentElement
      }
      for (let index = stack.length - 1; index >= 0; index -= 1) colour = over(stack[index], colour)
      return colour
    }

    const problems = []
    for (const element of document.querySelectorAll('body *')) {
      const own = Array.from(element.childNodes).some(
        (node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim() !== ''
      )
      if (!own) continue
      const style = getComputedStyle(element)
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) continue
      const rect = element.getBoundingClientRect()
      if (rect.width < 2 || rect.height < 2) continue
      const fg = parse(style.color)
      if (!fg) continue
      const bg = background(element)
      const fgOver = fg.a < 1 ? over(fg, bg) : fg
      const value = ratio(fgOver, bg)
      const size = Number.parseFloat(style.fontSize)
      const weight = Number(style.fontWeight) || 400
      const large = size >= 24 || (size >= 18.66 && weight >= 700)
      const required = large ? 3 : 4.5
      if (value + 0.01 < required) {
        problems.push({
          text: element.textContent.trim().slice(0, 40),
          className: String(element.className || element.tagName),
          color: style.color,
          background: `rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)})`,
          ratio: Number(value.toFixed(2)),
          required,
          size,
        })
      }
    }
    return problems
  })

  if (report.length === 0) {
    console.log(`✓ ${target}  every text node meets WCAG AA`)
  } else {
    failures += report.length
    console.log(`✗ ${target}  ${report.length} below AA`)
    for (const item of report.slice(0, 20)) {
      console.log(
        `   ${item.ratio}:1 (needs ${item.required}) ${item.size}px ${item.className} "${item.text}" ${item.color} on ${item.background}`,
      )
    }
  }
  await page.close()
}

await browser.close()
server.close()
process.exit(failures === 0 ? 0 : 1)
