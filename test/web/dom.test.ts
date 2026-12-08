// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createWebHost, type WebHost } from '../../src/web/index'
import {
  createSignal,
  dynamic,
  flushNow,
  Fragment,
  jsx,
  ScrollView,
  TextField,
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

function byText(root: ParentNode, text: string): HTMLElement {
  const found = Array.from(root.querySelectorAll<HTMLElement>('[data-tardis-ts]')).find(
    (element) => element.textContent === text && element.children.length === 0
  )
  if (!found) throw new Error(`no element with text ${text}`)
  return found
}

function click(element: Element): void {
  element.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }))
  element.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true }))
}

describe('web host', () => {
  it('renders text and maps style objects to CSS', () => {
    const app = mount(() =>
      jsx(
        'div',
        {
          style: {
            padding: 12,
            backgroundColor: '#ff0000',
            borderRadius: 8,
            fontStyle: 'italic',
            pointerEvents: 'none',
          },
        },
        jsx('h1', {}, 'Hello')
      )
    )
    const heading = byText(app, 'Hello')
    expect(heading.style.fontSize).toBe('32px')
    expect(heading.style.lineHeight).toBe('38px')
    const card = heading.parentElement as HTMLElement
    expect(card.style.padding).toBe('12px')
    expect(card.style.backgroundColor).toBe('rgb(255, 0, 0)')
    expect(card.style.borderRadius).toBe('8px')
    expect(card.style.fontStyle).toBe('italic')
    expect(card.style.pointerEvents).toBe('none')
    expect(card.style.display).toBe('flex')
  })

  it('maps text overflow and nowrap to CSS', () => {
    const app = mount(() =>
      jsx(
        'span',
        {
          style: {
            width: 80,
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
          },
        },
        'A long label'
      )
    )
    const label = byText(app, 'A long label')
    expect(label.style.textOverflow).toBe('ellipsis')
    expect(label.style.whiteSpace).toBe('nowrap')
    expect(label.style.overflow).toBe('hidden')
  })

  it('maps borders to CSS', () => {
    const app = mount(() =>
      jsx('div', {
        style: {
          width: 40,
          height: 40,
          borderWidth: 2,
          borderColor: '#ff0000',
          borderStyle: 'solid',
        },
      })
    )
    const box = app.querySelector<HTMLElement>('[data-tardis-ts]:not([data-tardis-ts="0"])')!
    expect(box.style.borderWidth).toBe('2px')
    expect(box.style.borderColor).toBe('rgb(255, 0, 0)')
    expect(box.style.borderStyle).toBe('solid')
  })

  it('updates dynamic text in place', () => {
    const [count, setCount] = createSignal(0)
    const app = mount(() => jsx('h1', {}, 'Count: ', dynamic(() => count())))
    expect(app.textContent).toBe('Count: 0')
    setCount(3)
    flushNow()
    expect(app.textContent).toBe('Count: 3')
  })

  it('clicks bubble from the text node to the button view', () => {
    const [count, setCount] = createSignal(0)
    const app = mount(() =>
      jsx(
        'div',
        {},
        jsx('button', { onClick: () => setCount((n) => n + 1) }, 'go'),
        jsx('p', {}, 'Count: ', dynamic(() => count()))
      )
    )
    expect(app.textContent).toContain('Count: 0')
    click(byText(app, 'go'))
    flushNow()
    expect(app.textContent).toContain('Count: 1')
  })

  it('unmounts conditional branches', () => {
    const [on, setOn] = createSignal(true)
    const app = mount(() =>
      jsx('div', {}, dynamic(() => (on() ? jsx('p', {}, 'shown') : null)))
    )
    expect(app.textContent).toContain('shown')
    setOn(false)
    flushNow()
    expect(app.textContent).not.toContain('shown')
  })

  it('renders fragments as display contents', () => {
    const app = mount(() =>
      jsx(Fragment, {}, jsx('div', {}, 'a'), jsx('div', {}, 'b'))
    )
    const fragment = app.querySelector<HTMLElement>(
      '[data-tardis-ts][style*="display: contents"]'
    )
    expect(fragment).not.toBeNull()
    expect(fragment!.children).toHaveLength(2)
    expect(app.textContent).toBe('ab')
  })

  it('dispatches double clicks to the nearest handler', () => {
    let clicks = 0
    const app = mount(() =>
      jsx('div', { onDoubleClick: () => (clicks += 1) }, 'Double')
    )
    byText(app, 'Double').dispatchEvent(
      new window.MouseEvent('dblclick', { bubbles: true })
    )
    flushNow()
    expect(clicks).toBe(1)
  })

  it('ignores unknown style keys', () => {
    const app = mount(() =>
      jsx('div', { style: { boxShadow: '0 0 1px red', padding: 4 } }, 'x')
    )
    const element = byText(app, 'x') as HTMLElement
    expect(element.style.boxShadow).toBe('')
    expect(element.parentElement!.style.padding).toBe('4px')
  })

  it('removes the root on dispose', () => {
    const app = mount(() => jsx('div', {}, 'bye'))
    expect(app.textContent).toContain('bye')
    handle!.dispose()
    handle = null
    expect(app.textContent).toBe('')
  })
})

describe('className', () => {
  it('maps className to the class attribute and updates reactively', () => {
    const [name, setName] = createSignal('one')
    const app = mount(() =>
      jsx('div', { className: () => `box ${name()}` }, 'content')
    )
    const box = app.querySelector<HTMLElement>('.box')!
    expect(box.getAttribute('class')).toBe('box one')
    setName('two')
    flushNow()
    expect(box.getAttribute('class')).toBe('box two')
  })
})

describe('web borders', () => {
  it('makes inline border widths visible by default', () => {
    const app = mount(() =>
      jsx('div', {
        className: 'bordered',
        style: {
          width: 40,
          height: 20,
          borderWidth: 1,
          borderColor: '#b3b0ad',
        },
      })
    )
    const element = app.querySelector<HTMLElement>('.bordered')!
    const style = window.getComputedStyle(element)
    expect(style.borderStyle).toBe('solid')
    expect(style.borderTopWidth).toBe('1px')
    expect(style.borderTopColor).toBe('rgb(179, 176, 173)')
  })
})

describe('web pointer release', () => {
  it('ends a pressed drag when the browser cancels the pointer', () => {
    const log: string[] = []
    const app = mount(() =>
      jsx(
        'div',
        {},
        jsx('div', {
          style: { width: 100, height: 100 },
          onPointerDown: () => log.push('down'),
          onPointerMove: () => log.push('move'),
          onPointerUp: () => log.push('up'),
        })
      )
    )
    const surface = Array.from(
      app.querySelectorAll<HTMLElement>('[data-tardis-ts]')
    ).at(-1)!

    surface.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }))
    expect(log).toEqual(['down'])

    window.dispatchEvent(new window.Event('pointercancel'))
    expect(log).toEqual(['down', 'up'])
  })
})

describe('text field caret placement', () => {
  it('appends after a focused field when caretOnFocus is end', () => {
    const [text, setText] = createSignal('ab')
    const app = mount(() =>
      jsx('div', {}, jsx(TextField, { value: () => text(), onChange: setText, caretOnFocus: 'end', ariaLabel: 'Cell' }))
    )
    const field = app.querySelector<HTMLElement>('[role="textbox"]')!
    field.focus()
    flushNow()
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'X', bubbles: true }))
    expect(text()).toBe('abX')
  })
})

describe('anchors', () => {
  it('renders a real link with its href', () => {
    const app = mount(() =>
      jsx('div', {}, jsx('a', { className: 'link', href: './docs/index.html' }, 'Docs'))
    )
    const link = app.querySelector<HTMLAnchorElement>('a.link')!
    expect(link).not.toBeNull()
    expect(link.getAttribute('href')).toBe('./docs/index.html')
    expect(link.textContent).toBe('Docs')
  })
})

describe('page scrolling', () => {
  it('leaves the wheel to the page when nothing consumes it', () => {
    const app = mount(() => jsx('div', {}, jsx('div', { style: { height: 4000 } }, 'tall')))
    const target = app.querySelector<HTMLElement>('[data-tardis-ts="1"]') ?? app
    const event = new window.WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true })
    target.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })

  it('stops the page when a scroll view consumes the wheel', () => {
    const app = mount(() =>
      jsx('div', {}, jsx(ScrollView, { height: 100, contentHeight: 800 }, [jsx('span', {}, 'rows')]))
    )
    const view = Array.from(app.querySelectorAll<HTMLElement>('[data-tardis-ts]')).at(-1)!
    const event = new window.WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true })
    view.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})

describe('anchor targets', () => {
  it('forwards an id so in-page links have somewhere to land', () => {
    const app = mount(() =>
      jsx('div', {}, jsx('section', { id: 'examples' }, jsx('span', {}, 'examples')))
    )
    expect(app.querySelector('#examples')).not.toBeNull()
    expect(app.querySelector('#examples')!.tagName).toBe('SECTION')
  })
})

describe('text field placeholder', () => {
  it('uses the themed placeholder colour, not the default grey', () => {
    const app = mount(() =>
      jsx(TextField, { value: () => '', placeholder: 'Search docs', placeholderColor: '#a89cc7' })
    )
    const placeholder = Array.from(app.querySelectorAll<HTMLElement>('span')).find(
      (element) => element.textContent === 'Search docs'
    )!
    expect(window.getComputedStyle(placeholder).color).toBe('rgb(168, 156, 199)')
  })
})
