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

function cell(app: HTMLElement, text: string): HTMLElement {
  const found = Array.from(app.querySelectorAll<HTMLElement>('[role="gridcell"]')).find(
    (element) => element.textContent === text
  )
  if (!found) throw new Error(`no cell ${text}`)
  return found
}

function key(dom: JSDOM, value: string): void {
  dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: value, bubbles: true }))
}

describe('spreadsheet in-cell editing', () => {
  it('types into the selected cell and commits with Enter', async () => {
    const { dom, app } = await mount('examples/spreadsheet/app.tsx')
    const target = cell(app, '120')
    target.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
    target.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))

    key(dom, '7')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(app.querySelector('[role="textbox"][aria-label="B2"]')).not.toBeNull()

    key(dom, '7')
    key(dom, 'Enter')
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(cell(app, '77')).toBeTruthy()
    expect(app.textContent).not.toContain('120')
  }, 120_000)

  it('cancels an edit with Escape', async () => {
    const { dom, app } = await mount('examples/spreadsheet/app.tsx')
    const target = cell(app, '120')
    target.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
    target.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))

    key(dom, 'x')
    await new Promise((resolve) => setTimeout(resolve, 0))
    key(dom, 'Escape')
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(cell(app, '120')).toBeTruthy()
  }, 120_000)
})
