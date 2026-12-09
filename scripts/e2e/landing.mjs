// Landing smoke: screenshots at desktop, tablet, and phone widths.
// Fails on console errors, page errors, or horizontal overflow.
//
// Usage: node scripts/e2e/landing.mjs [site-root] [out-dir]
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? 'site/dist')
const out = path.resolve(process.argv[3] ?? '/tmp/tardis-landing')
const widths = [
  ['desktop', 1440, 900],
  ['tablet', 820, 1000],
  ['phone', 390, 844],
]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}

const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0])
  const file = path.join(root, url.endsWith('/') ? `${url}index.html` : url)
  if (!file.startsWith(root)) return res.writeHead(403).end()
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404).end('not found')
  }
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port

const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim()
const { chromium } = await import(path.join(globalRoot, 'omniroute/node_modules/playwright/index.mjs'))
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

await mkdir(out, { recursive: true })
let failures = 0

for (const [name, width, height] of widths) {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  const response = await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' })
  await page.waitForTimeout(800)
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    height: document.body.scrollHeight,
  }))
  const overflow = size.scrollWidth > size.clientWidth
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true })
  const status = response?.status() ?? 0
  const pass = status === 200 && errors.length === 0 && !overflow
  if (!pass) failures += 1
  console.log(
    `${pass ? '✓' : '✗'} ${name} ${width}×${height}: ` +
      `status=${status} height=${size.height} ` +
      `overflow=${overflow ? `${size.scrollWidth - size.clientWidth}px` : 'no'} ` +
      `errors=${errors.length ? errors.join(' | ') : 'none'}`
  )
  await page.close()
}

// Supporting pages. 1440 is the widest target; the shared chrome is checked
// at the smaller widths on the landing page.
for (const route of ['how-it-works', 'benchmarks', 'status', 'get-started', 'faq']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  const response = await page.goto(`http://127.0.0.1:${port}/${route}/`, { waitUntil: 'load' })
  await page.waitForTimeout(500)
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  const overflow = size.scrollWidth > size.clientWidth
  await page.screenshot({ path: path.join(out, `${route}.png`), fullPage: true })
  const pass = (response?.status() ?? 0) === 200 && errors.length === 0 && !overflow
  if (!pass) failures += 1
  console.log(
    `${pass ? '✓' : '✗'} ${route}: ` +
      `status=${response?.status() ?? 0} ` +
      `overflow=${overflow ? `${size.scrollWidth - size.clientWidth}px` : 'no'} ` +
      `errors=${errors.length ? errors.join(' | ') : 'none'}`
  )
  await page.close()
}

// Light theme uses the same tokens and must render without overflow or errors.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load' })
  await page.getByRole('button', { name: 'Use light theme' }).click()
  await page.waitForTimeout(300)
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    bg: getComputedStyle(document.querySelector('.page')).backgroundColor,
  }))
  const overflow = size.scrollWidth > size.clientWidth
  const pass = errors.length === 0 && !overflow
  if (!pass) failures += 1
  await page.screenshot({ path: path.join(out, 'light.png'), fullPage: true })
  console.log(
    `${pass ? '✓' : '✗'} light theme: bg=${size.bg} ` +
      `overflow=${overflow ? `${size.scrollWidth - size.clientWidth}px` : 'no'} ` +
      `errors=${errors.length ? errors.join(' | ') : 'none'}`
  )
  await page.close()
}

await browser.close()
server.close()
process.exit(failures === 0 ? 0 : 1)
