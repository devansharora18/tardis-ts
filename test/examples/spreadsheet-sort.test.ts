import { afterEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { JSDOM } from 'jsdom'
import { bundleApp } from '../../src/compiler/bundle'
import { shiftFormula } from '../../examples/spreadsheet/lib/formula'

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

describe('shiftFormula', () => {
  it('shifts relative row references by the row delta', () => {
    expect(shiftFormula('=B2*C2', 3)).toBe('=B5*C5')
    expect(shiftFormula('=D2*0.62', -1)).toBe('=D1*0.62')
    expect(shiftFormula('=SUM(A1:A10)', 1)).toBe('=SUM(A2:A11)')
  })

  it('leaves pinned references, text and function names alone', () => {
    expect(shiftFormula('=$B$2', 3)).toBe('=$B$2')
    expect(shiftFormula('=$B2', 2)).toBe('=$B4')
    expect(shiftFormula('=LOG10(A1)', 1)).toBe('=LOG10(A2)')
    expect(shiftFormula('Widget Pro', 3)).toBe('Widget Pro')
    expect(shiftFormula('=B2*C2', 0)).toBe('=B2*C2')
  })
})

describe('spreadsheet sorting', () => {
  it('keeps formulas pointing at their own row after a sort', async () => {
    const { dom, app } = await mount('examples/spreadsheet/app.tsx')
    const gridcells = () =>
      Array.from(app.querySelectorAll<HTMLElement>('[role="gridcell"]'))

    const units = gridcells().find((element) => element.textContent === '120')!
    click(dom, units)
    const sort = app.querySelector<HTMLElement>('[role="button"][aria-label="Sort A→Z"]')!
    click(dom, sort)

    // Ascending by units puts Services (32 x 150) on the first data row.
    // Services keeps its own row's formula: 32 x 150.
    expect(gridcells()[10]!.textContent).toBe('Services')
    expect(gridcells()[11]!.textContent).toBe('32')
    expect(gridcells()[13]!.textContent).toBe('$4,800.00')
  }, 120_000)
})
