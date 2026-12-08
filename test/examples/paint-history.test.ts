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

describe('paint controls', () => {
  it('selects color and size, draws, undoes, redoes and clears', async () => {
    const { dom, app } = await mount('examples/paint/app.tsx')
    const canvas = app.querySelector<HTMLElement>('#paint-canvas')!
    const history = () => app.querySelector('#history-text')!.textContent
    const status = () => app.querySelector('#status-text')!.textContent
    const click = (element: Element) => {
      pointer(dom, element, 'pointerdown', 0, 0)
      pointer(dom, element, 'pointerup', 0, 0)
    }

    expect(status()).toBe('Ready')
    expect(history()).toBe('0 undo · 0 redo')
    click(app.querySelector('#color-f85149')!)
    click(app.querySelector('#size-14')!)
    expect(app.querySelector('#color-f85149')!.getAttribute('aria-pressed')).toBe('true')
    expect(app.querySelector('#size-14')!.getAttribute('aria-pressed')).toBe('true')
    expect(app.querySelector('#tool-text')!.textContent).toBe('Round brush')

    const before = canvas.getAttribute('src')
    pointer(dom, canvas, 'pointerdown', 20, 20)
    pointer(dom, canvas, 'pointermove', 40, 40)
    pointer(dom, canvas, 'pointerup', 40, 40)
    expect(history()).toBe('1 undo · 0 redo')
    expect(status()).toBe('Stroke saved')
    const stroke = canvas.getAttribute('src')
    expect(stroke).not.toBe(before)

    click(app.querySelector('#undo')!)
    expect(history()).toBe('0 undo · 1 redo')
    expect(status()).toBe('Undone')
    const undone = canvas.getAttribute('src')
    expect(undone).not.toBe(stroke)

    click(app.querySelector('#redo')!)
    expect(history()).toBe('1 undo · 0 redo')
    expect(status()).toBe('Redone')
    expect(canvas.getAttribute('src')).toBe(stroke)

    click(app.querySelector('#tool-eraser')!)
    expect(app.querySelector('#tool-text')!.textContent).toBe('Eraser')
    pointer(dom, canvas, 'pointerdown', 30, 30)
    pointer(dom, canvas, 'pointerup', 30, 30)
    expect(history()).toBe('2 undo · 0 redo')

    click(app.querySelector('#clear')!)
    expect(history()).toBe('3 undo · 0 redo')
    expect(status()).toBe('Canvas cleared')
    expect(canvas.getAttribute('src')).toBe(undone)
  }, 120_000)
})
