// Screenshot the docs at 1440, 820, and 390. Fail on overflow or console errors.
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve('site/dist')
const out = path.resolve('site/dist/docs/screenshots')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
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
for (const [name, width, height] of [
  ['desktop', 1440, 900],
  ['tablet', 820, 1000],
  ['phone', 390, 844],
]) {
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(String(error)))
  const response = await page.goto(`http://127.0.0.1:${port}/docs/`, { waitUntil: 'load' })
  await page.waitForTimeout(700)
  const size = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  const overflow = size.scrollWidth > size.clientWidth
  await page.screenshot({ path: path.join(out, `${name}.png`), fullPage: true })
  const pass = (response?.status() ?? 0) === 200 && errors.length === 0 && !overflow
  if (!pass) failures += 1
  console.log(
    `${pass ? '✓' : '✗'} docs ${name} ${width}×${height}: ` +
      `overflow=${overflow ? `${size.scrollWidth - size.clientWidth}px` : 'no'} ` +
      `errors=${errors.length ? errors.join(' | ') : 'none'}`
  )
  await page.close()
}

await browser.close()
server.close()
process.exit(failures === 0 ? 0 : 1)
