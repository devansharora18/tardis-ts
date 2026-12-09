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

function labelled(dom: JSDOM, label: string): HTMLElement {
  const found = dom.window.document.querySelector<HTMLElement>(
    `[role="button"][aria-label="${label}"]`
  )
  if (!found) throw new Error(`no button ${label}`)
  return found
}

function click(dom: JSDOM, element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
  element.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
}

describe('kanban views', () => {
  it('filters the board to the current owner and back', async () => {
    const { dom, app } = await mount('examples-extra/kanban/app.tsx')
    expect(app.textContent).toContain('Design tokens')
    expect(app.textContent).toContain('Docs site')

    click(dom, labelled(dom, 'My cards'))
    expect(app.textContent).toContain('2 of 6 cards')
    expect(app.textContent).toContain('Design tokens')
    expect(app.textContent).not.toContain('Docs site')

    click(dom, labelled(dom, 'Board'))
    expect(app.textContent).toContain('6 cards')
    expect(app.textContent).toContain('Docs site')
  }, 120_000)
})
