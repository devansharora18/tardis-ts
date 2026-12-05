// Pixel parity between the Vite reference landing and the Tardis TS build.
//
// Both pages share the same stylesheet, content and element structure, so any
// structural difference shows up as thousands of pixels. A handful of pixels is
// the floor: Chrome shapes a text run split across elements on either side of a
// link separately, which moves a few glyph edges by a fraction. The check allows
// 0.01% of the frame and always prints the exact count.
//
// Build both first:
//
//   (cd site/landing-next && npx next build)
//   node scripts/build-site.mjs
//   node scripts/e2e/parity.mjs
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { execFileSync, execSync } from 'node:child_process'
import path from 'node:path'

const TOLERANCE = 0.0001
const refDir = path.resolve(process.argv[2] ?? 'site/landing-next/out')
const tsDir = path.resolve(process.argv[3] ?? 'site/dist')
const out = path.resolve('/tmp/parity')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

function serve(root) {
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
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () =>
      resolve({ server, port: server.address().port })
    )
  })
}

const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim()
const { chromium } = await import(path.join(globalRoot, 'omniroute/node_modules/playwright/index.mjs'))
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

await mkdir(out, { recursive: true })
const ref = await serve(refDir)
const ts = await serve(tsDir)

function compare(a, b, diff) {
  try {
    execFileSync('magick', ['compare', '-metric', 'AE', a, b, diff], {
      stdio: ['ignore', 'ignore', 'pipe'],
    })
    return 0
  } catch (reason) {
    // ImageMagick exits 1 when the images differ; the count lands on stderr.
    const text = String(reason.stderr ?? '')
    const count = Number((/\d+/.exec(text) ?? ['NaN'])[0])
    return Number.isFinite(count) ? count : Number.POSITIVE_INFINITY
  }
}

let failures = 0
const viewports = [
  ['1440', 1440, 900],
  ['1280', 1280, 900],
  ['390', 390, 844],
]

for (const [label, width, height] of viewports) {
  const shots = []
  for (const [name, site] of [['ref', ref], ['ts', ts]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e.message ?? e)))
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text())
    })
    await page.goto(`http://127.0.0.1:${site.port}/`, { waitUntil: 'load' })
    await page.waitForTimeout(1200)
    const file = path.join(out, `${name}-${label}.png`)
    await page.screenshot({ path: file, fullPage: true })
    await page.close()
    if (errors.length) {
      console.log(`✗ ${name} ${label}: ${errors.join(' | ')}`)
      failures += 1
    }
    shots.push(file)
  }
  const diff = path.join(out, `diff-${label}.png`)
  const differing = compare(shots[0], shots[1], diff)
  const size = execFileSync('identify', ['-format', '%w %h', shots[0]], { encoding: 'utf8' })
    .trim()
    .split(' ')
    .map(Number)
  const total = (size[0] ?? 0) * (size[1] ?? 0)
  const allowed = Math.max(4, Math.round(total * TOLERANCE))
  const pass = differing <= allowed
  console.log(
    `${pass ? '✓' : '✗'} parity ${label}  differing-pixels=${differing}` +
      ` (limit ${allowed} of ${total}, ${((differing / total) * 100).toFixed(4)}%)`,
  )
  if (!pass) failures += 1
}

await browser.close()
ref.server.close()
ts.server.close()
process.exit(failures === 0 ? 0 : 1)
