// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createWebHost, type WebHost } from '../../src/web/index'
import { flushNow, jsx, render, type RenderHandle } from '../../src/scene/index'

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

describe('control cursors', () => {
  it('draws a role=button with the pointer, not the text caret', () => {
    const app = mount(() =>
      jsx('div', {}, jsx('div', { role: 'button', tabIndex: 0 }, 'Click me'))
    )
    const button = Array.from(app.querySelectorAll<HTMLElement>('[role="button"]'))[0]!
    expect(window.getComputedStyle(button).cursor).toBe('pointer')
  })

  it('disables the pointer for an aria-disabled control and keeps text fields as text', () => {
    const app = mount(() =>
      jsx(
        'div',
        {},
        jsx('div', { role: 'button', tabIndex: 0, 'aria-disabled': 'true' }, 'Done'),
        jsx('div', { role: 'textbox', tabIndex: 0 }, 'field')
      )
    )
    const done = app.querySelector<HTMLElement>('[role="button"]')!
    const field = app.querySelector<HTMLElement>('[role="textbox"]')!
    expect(done.getAttribute('aria-disabled')).toBe('true')
    expect(window.getComputedStyle(done).cursor).toBe('default')
    expect(window.getComputedStyle(field).cursor).toBe('text')
  })
})
