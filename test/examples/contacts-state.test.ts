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

describe('contacts app', () => {
  it('shows an empty state after the last contact is deleted', async () => {
    const { dom, app } = await mount('examples-extra/contacts/app.tsx')
    expect(app.textContent).toContain('Ada Lovelace')

    for (let i = 0; i < 4; i++) click(dom, button(dom, 'Delete contact'))

    expect(app.textContent).toContain('No contacts yet')
    expect(app.textContent).toContain('No contact selected. Add one to edit its details.')
    expect(app.textContent).not.toContain('Ada Lovelace')
    expect(app.textContent).toContain('0 contacts · 0 shown')

    click(dom, button(dom, 'New contact'))
    expect(app.querySelector('[aria-label="Name"]')).not.toBeNull()
    expect(app.textContent).toContain('1 contacts · 1 shown')
  }, 120_000)

  it('hides the detail panes when the search matches nothing', async () => {
    const { dom, app } = await mount('examples-extra/contacts/app.tsx')
    const search = app.querySelector<HTMLElement>('[aria-label="Search contacts"]')!
    click(dom, search)
    for (const key of 'zzz') {
      dom.window.dispatchEvent(new dom.window.KeyboardEvent('keydown', { key, bubbles: true }))
    }

    expect(app.textContent).toContain('No matches')
    expect(app.textContent).toContain('No contact matches this filter.')
    expect(app.textContent).not.toContain('Ada Lovelace')
  }, 120_000)
})
