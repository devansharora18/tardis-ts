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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tardis-docs-'))
  dirs.push(dir)
  const outfile = path.join(dir, 'app.js')
  const result = await bundleApp({ entry: path.join(root, entry), outfile, target: 'web' })
  const html = fs.readFileSync(result.shell!, 'utf8')
  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'http://localhost/docs/' })
  dom.window.eval(fs.readFileSync(outfile, 'utf8'))
  return { dom, app: dom.window.document.getElementById('app') as HTMLElement }
}

function sidebar(dom: JSDOM, label: string): HTMLElement {
  const found = Array.from(dom.window.document.querySelectorAll<HTMLElement>('.side-link')).find(
    (element) => element.textContent?.trim() === label
  )
  if (!found) throw new Error(`no sidebar item ${label}`)
  return found
}

function click(dom: JSDOM, element: Element): void {
  element.dispatchEvent(new dom.window.MouseEvent('pointerdown', { bubbles: true }))
  element.dispatchEvent(new dom.window.MouseEvent('pointerup', { bubbles: true }))
}

describe('docs navigation', () => {
  it('replaces the article when another section is selected', async () => {
    const { dom, app } = await mount('site/docs/app.tsx')
    const title = (): string => app.querySelector('.docs-title')?.textContent ?? ''
    expect(title()).toBe('Tardis TS')

    click(dom, sidebar(dom, 'Benchmarks'))
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(title()).toBe('Benchmarks')
    expect(app.querySelector('.docs-crumb')?.textContent).toContain('Benchmarks')
    expect(dom.window.location.hash).toBe('#benchmarks')
    expect(app.querySelector('.side-link-active')?.textContent).toBe('Benchmarks')
  }, 120_000)
})
