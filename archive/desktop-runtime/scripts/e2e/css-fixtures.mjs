// Reference behaviour for the CSS acceptance fixtures.
//
// Renders each fixtures/css/*.html in Chrome at two viewports, screenshots it
// and records the facts the Rust renderer must reproduce (rects, sticky offset,
// hit testing). The spike is compared against this file, not against a feeling.
//
// Usage: node scripts/e2e/css-fixtures.mjs [out-dir]
import { createServer } from 'node:http'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve('fixtures/css')
const out = path.resolve(process.argv[2] ?? '/tmp/fixtures')
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8' }

const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  const file = path.join(root, url === '/' ? 'index.html' : url)
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'text/html' })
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

await mkdir(out, { recursive: true })
const files = (await readdir(root)).filter((name) => name.endsWith('.html')).sort()
const report = {}

for (const file of files) {
  const name = file.replace('.html', '')
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message)))
  await page.goto(`http://127.0.0.1:${port}/${file}`, { waitUntil: 'load' })
  await page.waitForTimeout(200)

  const facts = await page.evaluate(() => {
    const rect = (selector) => {
      const element = document.querySelector(selector)
      if (!element) return null
      const box = element.getBoundingClientRect()
      return {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.round(box.width),
        height: Math.round(box.height),
      }
    }
    const scroller = document.querySelector('.scroller')
    if (scroller) scroller.scrollTop = 120
    else window.scrollTo(0, 200)
    const bar = document.querySelector('.bar')
    const overlay = document.querySelector('.overlay')
    const tile = document.querySelector('.tile')
    return {
      cells: [...document.querySelectorAll('.cell')].map((element) => {
        const box = element.getBoundingClientRect()
        return [Math.round(box.x), Math.round(box.y)]
      }),
      wide: rect('.wide'),
      box: rect('.box'),
      moved: rect('.moved'),
      outer: rect('.outer'),
      inner: rect('.inner'),
      barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null,
      overlay: overlay
        ? {
            right: Math.round(window.innerWidth - overlay.getBoundingClientRect().right),
            bottom: Math.round(window.innerHeight - overlay.getBoundingClientRect().bottom),
          }
        : null,
      tileHit: tile
        ? document.elementFromPoint(
            tile.getBoundingClientRect().x + tile.getBoundingClientRect().width / 2,
            tile.getBoundingClientRect().y + tile.getBoundingClientRect().height / 2,
          )?.className ?? null
        : null,
    }
  })

  await page.evaluate(() => {
    const scroller = document.querySelector('.scroller')
    if (scroller) scroller.scrollTop = 0
    else window.scrollTo(0, 0)
  })
  await page.waitForTimeout(100)
  await page.screenshot({ path: path.join(out, `${name}.png`) })
  report[name] = { facts, errors }
  console.log(`${errors.length ? '✗' : '✓'} ${name.padEnd(22)} ${errors.join(' | ')}`)
  await page.close()
}

await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
await browser.close()
server.close()
process.exit(Object.values(report).some((entry) => entry.errors.length) ? 1 : 0)
