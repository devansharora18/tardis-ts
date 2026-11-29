// Mechanical UX audit for every example: load each web bundle, collect runtime
// errors, layout overflow, clipped text and small hit targets at two viewports.
//
// Usage: node scripts/e2e/audit.mjs <web-root> <out-dir> [app ...]
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? '/tmp/tardis-web')
const out = path.resolve(process.argv[3] ?? '/tmp/e2e')
const only = process.argv.slice(4)

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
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
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port

const globalRoot = execSync('npm root -g', { encoding: 'utf8' }).trim()
const { chromium } = await import(path.join(globalRoot, 'omniroute/node_modules/playwright/index.mjs'))
const browser = await chromium.launch({
  headless: true,
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox'],
})

const apps = only.length
  ? only
  : (await import('node:fs/promises')).readdir(root).then((d) => d.sort())
const results = []

for (const app of await apps) {
  const dir = path.join(out, app)
  await mkdir(dir, { recursive: true })
  const entry = { app, errors: [], requests: [], viewports: {} }

  for (const [label, width, height] of [
    ['wide', 1280, 800],
    ['narrow', 800, 600],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
    page.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(`console: ${m.text()}`)
    })
    page.on('requestfailed', (r) => errors.push(`request: ${r.url()} ${r.failure()?.errorText ?? ''}`))
    try {
      await page.goto(`http://127.0.0.1:${port}/${app}/`, { waitUntil: 'load', timeout: 15000 })
      await page.waitForTimeout(app === 'weather' ? 7000 : 900)
      await page.screenshot({ path: path.join(dir, `${label}.png`) })
      const metrics = await page.evaluate(() => {
        const sx = document.documentElement.scrollWidth
        const sy = document.documentElement.scrollHeight
        const vw = innerWidth
        const vh = innerHeight
        const clipped = []
        const small = []
        const tiny = []
        for (const el of document.querySelectorAll('[data-tardis-ts]')) {
          const r = el.getBoundingClientRect()
          if (r.width === 0 || r.height === 0) continue
          const style = getComputedStyle(el)
          const deliberate = style.textOverflow === 'ellipsis'
          if (!deliberate && style.overflow === 'hidden' && el.scrollWidth > el.clientWidth + 2 && el.textContent?.trim())
            clipped.push({ text: el.textContent.trim().slice(0, 40), sw: el.scrollWidth, cw: el.clientWidth })
          const role = el.getAttribute('role') || el.tagName.toLowerCase()
          const name = el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 24) || ''
          if ((role === 'button' || el.tagName === 'BUTTON') && (r.width < 22 || r.height < 22))
            small.push({ role, name, w: Math.round(r.width), h: Math.round(r.height) })
          const fs = parseFloat(style.fontSize)
          if (fs && fs < 10) tiny.push({ role, name, fs })
        }
        return { scrollWidth: sx, scrollHeight: sy, vw, vh, overflowX: sx - vw, clipped: clipped.slice(0, 12), small: small.slice(0, 12), tiny: tiny.slice(0, 8) }
      })
      entry.viewports[label] = { ...metrics, errors }
    } catch (e) {
      entry.viewports[label] = { loadError: String(e) }
    }
    entry.errors.push(...errors.map((x) => `${label} ${x}`))
    await page.close()
  }
  results.push(entry)
  const v = entry.viewports
  const bad = entry.errors.length || v.wide?.overflowX > 0 || v.narrow?.overflowX > 0
  console.log(
    `${bad ? '✗' : '✓'} ${app.padEnd(15)} wide ovf=${v.wide?.overflowX ?? '?'} narrow ovf=${v.narrow?.overflowX ?? '?'}` +
      ` clipped=${(v.wide?.clipped?.length ?? 0) + (v.narrow?.clipped?.length ?? 0)}` +
      ` small=${(v.wide?.small?.length ?? 0) + (v.narrow?.small?.length ?? 0)}` +
      ` tiny=${(v.wide?.tiny?.length ?? 0) + (v.narrow?.tiny?.length ?? 0)}` +
      ` errors=${entry.errors.length}`,
  )
}

await writeFile(path.join(out, 'report.json'), JSON.stringify(results, null, 2))
await browser.close()
server.close()
