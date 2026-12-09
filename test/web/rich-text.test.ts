// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createWebHost, type WebHost } from '../../src/web/index'
import {
  flushNow,
  jsx,
  render,
  type RenderHandle,
} from '../../src/scene/index'

let host: WebHost | null = null
let handle: RenderHandle | null = null

beforeEach(() => {
  document.body.innerHTML = '<div id="app"></div>'
  host = createWebHost({ container: document.getElementById('app')! })
})

afterEach(() => {
  handle?.dispose()
  handle = null
  host?.dispose()
  host = null
  document.body.innerHTML = ''
})

function mount(factory: () => unknown): HTMLElement {
  handle = render(factory)
  flushNow()
  return document.getElementById('app')!
}

describe('rich text on the web host', () => {
  it('renders one span per run with inline styles', () => {
    const app = mount(() =>
      jsx('richText', {
        runs: [
          { text: 'Revenue ', bold: true },
          {
            text: 'closed',
            italic: true,
            underline: true,
            color: '#ff0000',
            family: 'Georgia',
            size: 18,
          },
        ],
        style: { width: 300, fontSize: 16, lineHeight: 24 },
      })
    )
    const rich = app.querySelector<HTMLElement>(
      '[data-tardis-ts]:not([data-tardis-ts="0"])'
    )!
    const spans = rich.querySelectorAll('span')
    expect(spans).toHaveLength(2)
    expect(spans[0]!.textContent).toBe('Revenue ')
    expect(spans[0]!.style.fontWeight).toBe('700')
    expect(spans[1]!.textContent).toBe('closed')
    expect(spans[1]!.style.fontStyle).toBe('italic')
    expect(spans[1]!.style.textDecoration).toBe('underline')
    expect(spans[1]!.style.color).toBe('rgb(255, 0, 0)')
    expect(spans[1]!.style.fontFamily).toBe('Georgia')
    expect(spans[1]!.style.fontSize).toBe('18px')
  })
})
