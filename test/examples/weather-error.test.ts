import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JSDOM } from 'jsdom'
import { bundleApp } from '../../src/compiler/bundle'

const root = path.resolve(__dirname, '../..')
const dirs: string[] = []

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

async function mount(entry: string): Promise<{ dom: JSDOM; app: HTMLElement }> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-app-'))
  dirs.push(dir)
  const outfile = path.join(dir, 'app.js')
  const result = await bundleApp({ entry: path.join(root, entry), outfile, target: 'web' })
  const html = fs.readFileSync(result.shell!, 'utf8')
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/' })
  // Make the live request fail the same way an offline host would.
  ;(dom.window as unknown as { fetch: unknown }).fetch = () =>
    Promise.reject(new Error('offline'))
  dom.window.eval(fs.readFileSync(outfile, 'utf8'))
  return { dom, app: dom.window.document.getElementById('app') as HTMLElement }
}

describe('weather errors', () => {
  it('shows a retry banner when the live request fails', async () => {
    const { dom, app } = await mount('examples-extra/weather/app.tsx')
    // The stubbed fetch rejects, so the automatic request fails.
    await new Promise((resolve) => setTimeout(resolve, 50))

    const alert = app.querySelector('[role="alert"]')
    expect(alert).not.toBeNull()
    const retry = Array.from(app.querySelectorAll<HTMLElement>('[role="button"]')).find(
      (element) => element.textContent === 'Retry'
    )
    expect(retry).toBeTruthy()

    retry!.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
    retry!.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(app.querySelector('[role="alert"]')).not.toBeNull()
  }, 120_000)
})
