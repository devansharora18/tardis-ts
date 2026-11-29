// Button sweep for every example: list each control, its cursor, and whether a
// real mouse click changes anything.
//
// `no-change` is a prompt, not a verdict: a control that is already active, opens
// the OS file chooser, or is a key on an empty display legitimately changes
// nothing. Only a wrong cursor or a new page error is a defect on its face.
//
// Usage: node scripts/e2e/buttons.mjs <web-root> <out-dir> [app ...]
import { createServer } from 'node:http'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'
import { execSync } from 'node:child_process'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? '/tmp/tardis-web')
const out = path.resolve(process.argv[3] ?? '/tmp/e2e/buttons')
const only = process.argv.slice(4)
const MAX_BUTTONS = 50
const SETTLE = 180
const CONCURRENCY = 4
const ELEMENT_TIMEOUT = 1200

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm' }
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

const apps = only.length ? only : (await readdir(root)).sort()
const report = []

async function sweep(app) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e.message ?? e)))
  page.on('console', (m) => {
    if (m.type() === 'error' && !m.text().includes('favicon')) errors.push(m.text())
  })
  page.setDefaultTimeout(ELEMENT_TIMEOUT)
  console.log(`… ${app}`)
  await page.goto(`http://127.0.0.1:${port}/${app}/`, { waitUntil: 'load', timeout: 20000 })
  await page.waitForTimeout(app === 'weather' ? 7000 : 800)

  const controls = page.locator('[role="button"], button')
  const total = Math.min(await controls.count(), MAX_BUTTONS)
  const rows = []

  for (let i = 0; i < total; i += 1) {
    // Reload between clicks: one click can switch views, delete controls or
    // open a panel, which would hide every later control from the sweep.
    if (i > 0) {
      await page.reload({ waitUntil: 'load' }).catch(() => {})
      await page.waitForTimeout(500)
    }
    if (i >= (await controls.count())) break
    const handle = controls.nth(i)
    let info
    try {
      info = await handle.evaluate((el) => {
        const style = getComputedStyle(el)
        const rect = el.getBoundingClientRect()
        return {
          name: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 40),
          role: el.getAttribute('role') ?? el.tagName.toLowerCase(),
          cursor: style.cursor,
          disabled: el.getAttribute('aria-disabled') === 'true',
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        }
      })
    } catch {
      continue
    }
    if (info.width === 0 || info.height === 0) continue

    await handle.scrollIntoViewIfNeeded().catch(() => {})
    const box = await handle.boundingBox().catch(() => null)
    if (!box) {
      rows.push({ ...info, click: 'offscreen' })
      continue
    }

    await page.evaluate(() => {
      const state = { count: 0 }
      ;(window).__probe = state
      state.observer = new MutationObserver((list) => {
        state.count += list.length
      })
      state.observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true })
    })

    const before = errors.length
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2).catch(() => {})
    await page.waitForTimeout(SETTLE)
    const mutations = await page.evaluate(() => {
      const state = (window).__probe
      state?.observer?.disconnect()
      return state?.count ?? 0
    })

    rows.push({
      ...info,
      click: mutations === 0 ? 'no-change' : 'ok',
      mutations,
      newErrors: errors.slice(before),
    })
  }

  const badCursor = rows.filter((row) => !row.disabled && !['pointer', 'cell', 'text'].includes(row.cursor))
  const dead = rows.filter((row) => row.click === 'no-change' && !row.disabled)
  const disabled = rows.filter((row) => row.disabled)

  const entry = { app, total: rows.length, badCursor, dead, disabled, errors, rows }
  const marker = badCursor.length || errors.length ? '✗' : dead.length ? '?' : '✓'
  console.log(
    `${marker} ${app.padEnd(15)} controls=${String(rows.length).padStart(2)}` +
      ` wrong-cursor=${badCursor.length} no-change=${dead.length} disabled=${disabled.length} errors=${errors.length}`,
  )
  await page.close()
  return entry
}

const results = []
let next = 0
async function worker() {
  while (next < apps.length) {
    const app = apps[next++]
    try {
      results.push(await sweep(app))
    } catch (reason) {
      console.log(`✗ ${app} crashed: ${String(reason).slice(0, 120)}`)
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker))
report.push(...results.sort((a, b) => apps.indexOf(a.app) - apps.indexOf(b.app)))

await mkdir(out, { recursive: true })
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
await browser.close()
server.close()
