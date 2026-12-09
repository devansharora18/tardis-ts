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

function button(dom: JSDOM, text: string): HTMLElement {
  const found = Array.from(
    dom.window.document.querySelectorAll<HTMLElement>('[role="button"]')
  ).find((element) => element.textContent?.trim() === text)
  if (!found) throw new Error(`no button ${text}`)
  return found
}

function click(dom: JSDOM, element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
  element.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
}

function key(dom: JSDOM, value: string): void {
  dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key: value, bubbles: true }))
}

describe('calculator keyboard', () => {
  it('evaluates once when Enter is pressed with a key button focused', async () => {
    const { dom, app } = await mount('examples-extra/calculator/app.tsx')
    click(dom, button(dom, '7'))
    key(dom, '+')
    key(dom, '2')
    key(dom, 'Enter')

    expect(app.textContent).toContain('7+2 = 9')
    expect(app.textContent).not.toContain('7+27')
  }, 120_000)

  it('presses the focused key with Space and keeps routing typed keys', async () => {
    const { dom, app } = await mount('examples-extra/calculator/app.tsx')
    click(dom, button(dom, '7'))
    key(dom, '+')
    key(dom, ' ')
    key(dom, 'Enter')

    expect(app.textContent).toContain('7+7 = 14')
  }, 120_000)
})
