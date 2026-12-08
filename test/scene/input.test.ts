// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createWebHost, type WebHost } from '../../src/web/index'
import {
  createSignal,
  dispatchEvent,
  flushNow,
  focusNode,
  jsx,
  readClipboard,
  render,
  TextField,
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

function app(): HTMLElement {
  return document.getElementById('app')!
}

function key(value: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(
    new window.KeyboardEvent('keydown', { key: value, bubbles: true, ...init })
  )
  flushNow()
}

function fieldElement(): HTMLElement {
  return app().querySelector<HTMLElement>('[role="textbox"]')!
}

function focusField(): void {
  focusNode(Number(fieldElement().getAttribute('data-tardis-ts')))
}

function type(text: string): void {
  for (const char of text) key(char)
}

describe('TextField selection', () => {
  it('selects with shift+arrows and collapses on plain movement', () => {
    const [value, setValue] = createSignal('abcd')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    key('End')
    key('ArrowLeft', { shiftKey: true })
    key('ArrowLeft', { shiftKey: true })
    expect(fieldElement().querySelector('span[style*="background"]')).not.toBeNull()

    key('ArrowLeft')
    type('X')
    expect(value()).toBe('abXcd')
  })

  it('replaces the whole value after ctrl+a and typing', () => {
    const [value, setValue] = createSignal('old')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    key('a', { ctrlKey: true })
    type('new')
    expect(value()).toBe('new')
  })

  it('cuts and copies only the selection', () => {
    const [value, setValue] = createSignal('hello world')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    key('End')
    for (let index = 0; index < 5; index += 1) key('ArrowLeft', { shiftKey: true })
    key('c', { ctrlKey: true })
    expect(readClipboard()).toBe('world')

    key('x', { ctrlKey: true })
    expect(value()).toBe('hello ')
    expect(readClipboard()).toBe('world')
  })

  it('deletes a selection with backspace', () => {
    const [value, setValue] = createSignal('abcdef')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    key('End')
    key('Home', { shiftKey: true })
    key('Backspace')
    expect(value()).toBe('')
  })

  it('moves by word with alt+arrow', () => {
    const [value, setValue] = createSignal('one two three')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    key('End')
    key('ArrowLeft', { altKey: true })
    expect(value()).toBe('one two three')
    type('|')
    expect(value()).toBe('one two |three')
    key('ArrowLeft', { altKey: true })
    key('ArrowLeft', { altKey: true })
    type('|')
    expect(value()).toBe('one |two |three')
  })
})

describe('TextField multiline', () => {
  it('inserts newlines and exposes aria-multiline', () => {
    const [value, setValue] = createSignal('')
    handle = render(() =>
      jsx(TextField, {
        value: () => value(),
        onChange: setValue,
        multiline: true,
        ariaLabel: 'Notes',
      })
    )
    expect(fieldElement().getAttribute('aria-multiline')).toBe('true')
    focusField()
    type('ab')
    key('Enter')
    type('cd')
    expect(value()).toBe('ab\ncd')
    expect(app().textContent).toContain('ab')
    expect(app().textContent).toContain('cd')
  })

  it('moves vertically keeping the column', () => {
    const [value, setValue] = createSignal('abc\nde')
    handle = render(() =>
      jsx(TextField, {
        value: () => value(),
        onChange: setValue,
        multiline: true,
      })
    )
    focusField()
    key('ArrowDown')
    key('End')
    key('ArrowUp')
    type('X')
    expect(value()).toBe('abXc\nde')
    key('ArrowDown')
    type('Y')
    expect(value()).toBe('abXc\ndeY')
  })

  it('home and end act on the caret line', () => {
    const [value, setValue] = createSignal('abc\ndef')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue, multiline: true })
    )
    focusField()
    key('Home')
    type('X')
    expect(value()).toBe('Xabc\ndef')
    key('ArrowDown')
    key('End')
    type('Y')
    expect(value()).toBe('Xabc\ndefY')
    key('Home')
    type('Z')
    expect(value()).toBe('Xabc\nZdefY')
  })

  it('submits on ctrl+enter but not plain enter', () => {
    const onSubmit = vi.fn()
    handle = render(() =>
      jsx(TextField, { multiline: true, onSubmit })
    )
    focusField()
    key('Enter')
    expect(onSubmit).not.toHaveBeenCalled()
    key('Enter', { ctrlKey: true })
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('keeps a minimum row height', () => {
    handle = render(() => jsx(TextField, { multiline: true, rows: 3 }))
    const field = fieldElement()
    expect(field.style.minHeight).toBe(`${3 * 22 + 16}px`)
  })
})

describe('focus tree', () => {
  it('moves tab focus forward and backward', () => {
    const [first, setFirst] = createSignal('')
    const [second, setSecond] = createSignal('')
    const focusFirst = vi.fn()
    const focusSecond = vi.fn()
    handle = render(() =>
      jsx(
        'div',
        {},
        jsx(TextField, {
          value: () => first(),
          onChange: setFirst,
          onFocus: focusFirst,
          ariaLabel: 'First',
        }),
        jsx(TextField, {
          value: () => second(),
          onChange: setSecond,
          onFocus: focusSecond,
          ariaLabel: 'Second',
        })
      )
    )
    const fields = app().querySelectorAll<HTMLElement>('[role="textbox"]')
    focusNode(Number(fields[0].getAttribute('data-tardis-ts')))
    focusFirst.mockClear()
    key('Tab')
    expect(focusSecond).toHaveBeenCalledTimes(1)
    type('x')
    expect(second()).toBe('x')
    expect(first()).toBe('')

    key('Tab', { shiftKey: true })
    expect(focusFirst).toHaveBeenCalledTimes(1)
    type('y')
    expect(first()).toBe('y')
    expect(second()).toBe('x')
  })
})

describe('TextField tab hook', () => {
  it('lets a field intercept tab before focus moves', () => {
    const seen: boolean[] = []
    handle = render(() =>
      jsx(TextField, {
        value: 'x',
        onTab: (event) => {
          seen.push(event.mods?.shift === true)
          event.defaultPrevented = true
        },
      })
    )
    focusField()
    key('Tab')
    key('Tab', { shiftKey: true })
    expect(seen).toEqual([false, true])
  })
})

describe('IME composition', () => {
  it('previews composition text and commits it', () => {
    const [value, setValue] = createSignal('')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue, ariaLabel: 'Name' })
    )
    focusField()
    key('ArrowLeft')
    const ime = document.querySelector('textarea')!
    expect(ime).not.toBeNull()

    ime.dispatchEvent(new window.CompositionEvent('compositionstart', { data: '' }))
    ime.dispatchEvent(
      new window.CompositionEvent('compositionupdate', { data: 'にほ' })
    )
    flushNow()
    expect(app().textContent).toContain('にほ')
    expect(value()).toBe('')

    ime.dispatchEvent(
      new window.CompositionEvent('compositionend', { data: '日本' })
    )
    flushNow()
    expect(value()).toBe('日本')
    expect(app().textContent).not.toContain('にほ')
  })

  it('accepts committed IME text through the scene event bridge', () => {
    const [value, setValue] = createSignal('')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    dispatchEvent({ type: 'text', composition: 'end', text: '日本' })
    expect(value()).toBe('日本')
  })
})

describe('accessibility actions', () => {
  it('focuses and activates nodes from host actions', () => {
    const onFocus = vi.fn()
    const onClick = vi.fn()
    handle = render(() =>
      jsx(
        'button',
        { onClick, onFocus, ariaLabel: 'Save' },
        'Save'
      )
    )
    const element = app().querySelector('button')!
    const id = Number(element.getAttribute('data-tardis-ts'))
    dispatchEvent({ type: 'a11y', action: 'focus', node: id })
    expect(onFocus).toHaveBeenCalledTimes(1)
    dispatchEvent({ type: 'a11y', action: 'default', node: id })
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('replaces text field content from a set-value action', () => {
    const [value, setValue] = createSignal('old')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    focusField()
    const id = Number(fieldElement().getAttribute('data-tardis-ts'))
    dispatchEvent({ type: 'a11y', action: 'set-value', node: id, text: 'Ada' })
    expect(value()).toBe('Ada')
  })
})

describe('TextField code editing aids', () => {
  it('inserts spaces on tab when enabled and still traverses otherwise', () => {
    const [value, setValue] = createSignal('ab')
    handle = render(() =>
      jsx(TextField, {
        value: () => value(),
        onChange: setValue,
        multiline: true,
        tabInserts: true,
      })
    )
    focusField()
    key('End')
    key('Tab')
    expect(value()).toBe('ab  ')
    key('Tab', { shiftKey: true })
    expect(value()).toBe('ab')
  })

  it('keeps the current indentation on enter', () => {
    const [value, setValue] = createSignal('  const x = 1')
    handle = render(() =>
      jsx(TextField, {
        value: () => value(),
        onChange: setValue,
        multiline: true,
        autoIndent: true,
      })
    )
    focusField()
    key('End')
    key('Enter')
    type('y')
    expect(value()).toBe('  const x = 1\n  y')
  })
})

describe('pointer focus stability', () => {
  it('keeps typing after clicking a rendered text run', () => {
    const [value, setValue] = createSignal('ab')
    handle = render(() =>
      jsx(TextField, { value: () => value(), onChange: setValue })
    )
    const run = app().querySelector<HTMLElement>('[role="textbox"] span')!
    run.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }))
    run.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true }))
    flushNow()
    key('Z')
    expect(value()).toBe('Zab')
  })
})


describe('TextField theme', () => {
  it('applies theme colors, borders, and the caret color', () => {
    handle = render(() =>
      jsx(TextField, {
        value: 'x',
        backgroundColor: '#ffffff',
        color: '#201f1e',
        caretColor: '#107c41',
        selectionColor: '#cfe8dc',
        borderWidth: 1,
        borderColor: '#d2d0ce',
        fontSize: 12,
      })
    )
    const element = fieldElement()
    expect(element.style.backgroundColor).toBe('rgb(255, 255, 255)')
    expect(element.style.color).toBe('rgb(32, 31, 30)')
    expect(element.style.borderWidth).toBe('1px')
    focusField()
    flushNow()
    const caret = Array.from(element.querySelectorAll('div')).find(
      (child) => child.style.backgroundColor === 'rgb(16, 124, 65)'
    )
    expect(caret).toBeTruthy()
  })
})
