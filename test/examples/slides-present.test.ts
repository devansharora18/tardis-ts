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
  dom.window.eval(fs.readFileSync(outfile, 'utf8'))
  return { dom, app: dom.window.document.getElementById('app') as HTMLElement }
}

function click(dom: JSDOM, element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
  element.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
}

function key(dom: JSDOM, value: string): void {
  dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: value, bubbles: true }))
}

describe('slides presentation', () => {
  it('advances slides with arrow keys and exits with Escape', async () => {
    const { dom, app } = await mount('examples-extra/slides/app.tsx')
    const present = app.querySelector<HTMLElement>('[role="button"][aria-label="Present"]')!
    click(dom, present)
    // The surface focuses itself on the next microtask.
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(app.textContent).toContain('SLIDE SHOW')
    expect(app.textContent).toContain('1 / 5')

    key(dom, 'ArrowRight')
    expect(app.textContent).toContain('2 / 5')

    key(dom, 'ArrowLeft')
    expect(app.textContent).toContain('1 / 5')

    key(dom, 'Escape')
    expect(app.textContent).not.toContain('SLIDE SHOW')
  }, 120_000)
})
