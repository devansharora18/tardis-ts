// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createWebHost, type WebHost } from '../../src/web/index'
import {
  flushNow,
  focusNode,
  jsx,
  render,
  type RenderHandle,
  type SceneEvent,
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

function app(): HTMLElement {
  return document.getElementById('app')!
}

function leaf(text: string): HTMLElement {
  const found = Array.from(app().querySelectorAll<HTMLElement>('[data-tardis-ts]'))
    .filter((element) => element.children.length === 0)
    .find((element) => element.textContent === text)
  if (!found) throw new Error(`no element ${text}`)
  return found
}

function key(key: string, phase: 'down' | 'up' = 'down'): void {
  window.dispatchEvent(
    new window.KeyboardEvent(`key${phase}`, { key, bubbles: true })
  )
}

describe('keyboard', () => {
  it('dispatches key events to the focused node and bubbles', () => {
    const seen: string[] = []
    let clicks = 0
    handle = render(() =>
      jsx(
        'div',
        { onKeyDown: (event: SceneEvent) => seen.push(String(event.key)) },
        jsx('button', { onClick: () => (clicks += 1) }, 'go')
      )
    )
    const text = leaf('go')
    focusNode(Number(text.getAttribute('data-tardis-ts')))
    key('a')
    flushNow()
    expect(seen).toEqual(['a'])

    key('Enter')
    expect(clicks).toBe(1)
    expect(seen).toContain('Enter')
  })

  it('keeps DOM focus in sync with scene tab traversal', () => {
    handle = render(() =>
      jsx(
        'div',
        {},
        jsx('button', { id: 'first' }, 'first'),
        jsx('div', { id: 'field', role: 'textbox', tabIndex: 0 }, 'field'),
        jsx('button', { id: 'last' }, 'last')
      )
    )
    ;(document.getElementById('first') as HTMLElement).focus()
    key('Tab')
    flushNow()
    const field = document.activeElement as HTMLElement | null
    expect(field?.id === 'field' || field?.getAttribute('aria-hidden') === 'true').toBe(true)
    key('Tab')
    flushNow()
    expect(document.activeElement?.id).toBe('last')
  })

  it('suppresses the browser tab default when a handler consumes it', () => {
    handle = render(() =>
      jsx(
        'div',
        {
          role: 'textbox',
          tabIndex: 0,
          onTab: (event: SceneEvent) => {
            event.defaultPrevented = true
          },
        },
        'field'
      )
    )
    focusNode(Number(leaf('field').getAttribute('data-tardis-ts')))
    const event = new window.KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
    })
    window.dispatchEvent(event)
    flushNow()
    expect(event.defaultPrevented).toBe(true)
  })

  it('calls onKeyUp separately', () => {
    const up: string[] = []
    handle = render(() =>
      jsx('div', { onKeyUp: (event: SceneEvent) => up.push(String(event.key)) }, 'x')
    )
    focusNode(Number(leaf('x').getAttribute('data-tardis-ts')))
    key('b', 'up')
    expect(up).toEqual(['b'])
  })

  it('sets focus on pointer down', () => {
    const seen: string[] = []
    handle = render(() =>
      jsx('div', { onKeyDown: (event: SceneEvent) => seen.push(String(event.key)) }, 'click me')
    )
    const text = leaf('click me')
    text.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }))
    key('c')
    expect(seen).toEqual(['c'])
  })
})
