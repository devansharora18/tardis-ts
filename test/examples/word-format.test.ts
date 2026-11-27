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

describe('word formatting', () => {
  it('opens the source pane and inserts in one click', async () => {
    const { dom, app } = await mount('examples/word/app.tsx')
    expect(app.querySelector('[aria-label="Markdown source"]')).toBeNull()

    const bold = app.querySelector<HTMLElement>('[role="button"][aria-label="bold"]')!
    click(dom, bold)
    await new Promise((resolve) => setTimeout(resolve, 0))

    const source = app.querySelector<HTMLElement>('[aria-label="Markdown source"]')
    expect(source).not.toBeNull()
    expect(source!.textContent).toContain('**bold**')
  }, 120_000)
})
