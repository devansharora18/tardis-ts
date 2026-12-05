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

function pointer(dom: JSDOM, element: Element, type: string, x: number, y: number): void {
  element.dispatchEvent(
    new dom.window.MouseEvent(type, { bubbles: true, clientX: x, clientY: y })
  )
}

describe('paint app', () => {
  it('updates the undo counter while the stack is a plain array', async () => {
    const { dom, app } = await mount('examples/paint/app.tsx')
    const canvas = app.querySelector<HTMLElement>('img')!

    expect(app.textContent).toContain('0 undo · 0 redo')
    pointer(dom, canvas, 'pointerdown', 20, 20)
    pointer(dom, canvas, 'pointermove', 40, 40)
    pointer(dom, canvas, 'pointerup', 40, 40)
    expect(app.textContent).toContain('1 undo · 0 redo')
    expect(app.textContent).toContain('Stroke saved')
  }, 120_000)
})
