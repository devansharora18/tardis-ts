// Text input built from scene primitives, so it works on web and native.
//
// Editing model: `anchor` is where the selection began and `caret` is the
// active end. Shift+movement extends from the anchor; plain movement collapses
// the selection. Rendering splits each line into plain/highlighted runs and
// places the caret at its exact offset.

import { pasteClipboard, writeClipboard } from './clipboard'
import { dynamic, jsx } from './jsx'
import { createEffect, createSignal, untrack } from './signals'
import type { SceneEvent, SceneNode } from './types'
type MaybeGetter<T> = T | (() => T)

function read<T>(value: MaybeGetter<T> | undefined, fallback: T): T {
  if (value === undefined) return fallback
  let current: unknown = value
  while (typeof current === 'function') current = (current as () => unknown)()
  return current as T
}

const LINE_HEIGHT = 22
const CARET_HEIGHT = 20
const SELECTION_COLOR = '#264f78'
const CARET_COLOR = '#7ee787'

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

function isSpace(char: string | undefined): boolean {
  return char !== undefined && /\s/.test(char)
}

function previousWord(text: string, at: number): number {
  let index = at
  while (index > 0 && isSpace(text[index - 1])) index -= 1
  while (index > 0 && !isSpace(text[index - 1])) index -= 1
  return index
}

function nextWord(text: string, at: number): number {
  let index = at
  while (index < text.length && isSpace(text[index])) index += 1
  while (index < text.length && !isSpace(text[index])) index += 1
  return index
}

interface Line {
  text: string
  start: number
  end: number
}

function splitLines(text: string): Line[] {
  const lines: Line[] = []
  let start = 0
  for (let index = 0; index <= text.length; index += 1) {
    if (index === text.length || text[index] === '\n') {
      lines.push({ text: text.slice(start, index), start, end: index })
      start = index + 1
    }
  }
  return lines
}

function lineIndexAt(lines: Line[], caret: number): number {
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (caret >= line.start && caret <= line.end) return index
  }
  return lines.length - 1
}

export interface TextToken {
  start: number
  end: number
  color?: string
  backgroundColor?: string
  fontWeight?: number
}

export interface TextFieldProps {
  /** Element id, also used by `label for`. */
  id?: MaybeGetter<string>
  /** Controlled value. */
  value?: MaybeGetter<string>
  /** Initial value for an uncontrolled field. */
  defaultValue?: MaybeGetter<string>
  /** Called on every edit with the next value. */
  onChange?: (value: string) => void
  /** Empty-state text. */
  placeholder?: MaybeGetter<string>
  /** Accessible name when there is no visible label. */
  ariaLabel?: MaybeGetter<string>
  /** Field width in points. */
  width?: MaybeGetter<number>
  /** Font family override. */
  fontFamily?: MaybeGetter<string>
  /** Insert a tab character instead of moving focus. */
  tabInserts?: MaybeGetter<boolean>
  /** Keep the previous line's indentation after Enter. */
  autoIndent?: MaybeGetter<boolean>
  /** Wrap long lines instead of scrolling horizontally. */
  wrap?: MaybeGetter<boolean>
  /** Called when the caret or selection moves. */
  onCaretChange?: (offset: number) => void
  /** Called before the field handles a key. */
  onKeyDown?: (event: SceneEvent) => void
  /** Runs before Tab moves focus; set defaultPrevented to keep focus here. */
  onTab?: (event: SceneEvent) => void
  /** Return tokens to color one rendered line. */
  highlightLine?: (line: string, index: number) => TextToken[] | undefined
  /** Return a style for one rendered line. */
  lineStyle?: (index: number) => Record<string, unknown> | undefined
  /** Block edits and focus. */
  disabled?: MaybeGetter<boolean>
  /** Allow newlines. */
  multiline?: MaybeGetter<boolean>
  /** Minimum visible rows; the field grows with its content. */
  rows?: MaybeGetter<number>
  /** Enter or Ctrl/Cmd+Enter. */
  onSubmit?: () => void
  /** Focus lost. */
  onBlur?: () => void
  /** Focus gained. */
  onFocus?: () => void
  /** Where the caret starts when the field receives focus. */
  caretOnFocus?: MaybeGetter<'start' | 'end' | 'select'>
  /** Theme overrides. Defaults preserve the original dark field. */
  backgroundColor?: MaybeGetter<string>
  /** Text color. */
  color?: MaybeGetter<string>
  /** Placeholder color. */
  placeholderColor?: MaybeGetter<string>
  /** Selection background. */
  selectionColor?: MaybeGetter<string>
  /** Caret color. */
  caretColor?: MaybeGetter<string>
  /** Border color; `transparent` by default. */
  borderColor?: MaybeGetter<string>
  /** Border width in points. */
  borderWidth?: MaybeGetter<number>
  /** Corner radius in points. */
  borderRadius?: MaybeGetter<number>
  /** Font size in points. */
  fontSize?: MaybeGetter<number>
  /** Font weight. */
  fontWeight?: MaybeGetter<number>
  /** Font style. */
  fontStyle?: MaybeGetter<'normal' | 'italic'>
  /** Horizontal text alignment. */
  textAlign?: MaybeGetter<'left' | 'center' | 'right'>
  /** Line height in points. */
  lineHeight?: MaybeGetter<number>
  /** Inner padding in points. */
  padding?: MaybeGetter<number>
  /** Exact container height. Useful for dense grid cells. */
  height?: MaybeGetter<number>
}

/**
 * Edit a plain text value with selection, clipboard, IME, and keyboard navigation.
 *
 * @example
 * import { TextField } from '@devansharora18/tardis-ts'
 */
export function TextField(props: TextFieldProps): SceneNode {
  const controlled = props.value !== undefined
  const [internal, setInternal] = createSignal(
    untrack(() => read(props.value, read(props.defaultValue, '')))
  )
  const [caret, setCaret] = createSignal(0)
  const [anchor, setAnchor] = createSignal(0)
  const [focused, setFocused] = createSignal(false)
  const [preedit, setPreedit] = createSignal('')

  // Column to keep when moving vertically through lines of different lengths.
  let goalColumn: number | null = null

  const value = (): string => (controlled ? read(props.value, '') : internal())
  const disabled = (): boolean => read(props.disabled, false)
  const multiline = (): boolean => read(props.multiline, false)
  const tabInserts = (): boolean => read(props.tabInserts, false)
  const autoIndent = (): boolean => read(props.autoIndent, false)
  const wrap = (): boolean => read(props.wrap, true)
  const safeCaret = (): number => clamp(caret(), 0, value().length)
  const selectionStart = (): number => Math.min(anchor(), safeCaret())
  const selectionEnd = (): number => Math.max(anchor(), safeCaret())
  const hasSelection = (): boolean => selectionStart() !== selectionEnd()

  const commit = (next: string): void => {
    if (disabled()) return
    props.onChange?.(next)
    if (!controlled) setInternal(next)
  }

  const collapse = (at: number): void => {
    const next = clamp(at, 0, value().length)
    setAnchor(next)
    setCaret(next)
    goalColumn = null
  }

  const moveTo = (next: number, extend: boolean): void => {
    const target = clamp(next, 0, value().length)
    if (!extend) setAnchor(target)
    setCaret(target)
    goalColumn = null
  }

  const replaceSelection = (text: string): void => {
    const current = value()
    const start = selectionStart()
    const end = selectionEnd()
    commit(current.slice(0, start) + text + current.slice(end))
    collapse(start + text.length)
  }

  const insert = (text: string): void => {
    if (disabled() || text === '') return
    replaceSelection(multiline() ? text : text.replace(/\r?\n/g, ' '))
  }

  const onTab = (event: SceneEvent): void => {
    props.onTab?.(event)
    if (event.defaultPrevented) return
    if (disabled() || !tabInserts()) return
    event.defaultPrevented = true
    if (event.mods?.shift) {
      const at = safeCaret()
      const current = value()
      if (at >= 2 && current.slice(at - 2, at) === '  ') {
        commit(current.slice(0, at - 2) + current.slice(at))
        collapse(at - 2)
      } else if (at >= 1 && current[at - 1] === ' ') {
        commit(current.slice(0, at - 1) + current.slice(at))
        collapse(at - 1)
      }
      return
    }
    insert('  ')
  }

  const deleteBackward = (): void => {
    if (hasSelection()) {
      replaceSelection('')
      return
    }
    const at = safeCaret()
    if (at > 0) {
      commit(value().slice(0, at - 1) + value().slice(at))
      collapse(at - 1)
    }
  }

  const deleteForward = (): void => {
    if (hasSelection()) {
      replaceSelection('')
      return
    }
    const at = safeCaret()
    if (at < value().length) {
      commit(value().slice(0, at) + value().slice(at + 1))
      collapse(at)
    }
  }

  const selectAll = (): void => {
    setAnchor(0)
    setCaret(value().length)
    goalColumn = null
  }

  const copy = (): void => {
    if (hasSelection()) {
      writeClipboard(value().slice(selectionStart(), selectionEnd()))
    }
  }

  const cut = (): void => {
    if (!hasSelection()) return
    writeClipboard(value().slice(selectionStart(), selectionEnd()))
    replaceSelection('')
  }

  const vertical = (direction: -1 | 1, extend: boolean): void => {
    if (!multiline()) {
      moveTo(direction < 0 ? 0 : value().length, extend)
      return
    }
    const lines = splitLines(value())
    const currentIndex = lineIndexAt(lines, safeCaret())
    const current = lines[currentIndex]
    const column = goalColumn ?? safeCaret() - current.start
    const target = lines[clamp(currentIndex + direction, 0, lines.length - 1)]
    const next = clamp(target.start + Math.min(column, target.text.length), 0, value().length)
    if (!extend) setAnchor(next)
    setCaret(next)
    goalColumn = column
  }

  const onText = (event: SceneEvent): void => {
    if (disabled()) return
    const text = event.text ?? ''
    if (event.composition === 'update') {
      setPreedit(text)
      return
    }
    if (event.composition === 'end') {
      setPreedit('')
      if (event.replace) {
        setAnchor(0)
        setCaret(value().length)
      }
      insert(text)
      return
    }
    insert(text)
  }

  const onKeyDown = (event: SceneEvent): void => {
    props.onKeyDown?.(event)
    if (event.defaultPrevented) return
    if (disabled() || event.composing) return
    const key = event.key ?? ''
    const mods = event.mods ?? { ctrl: false, shift: false, alt: false, meta: false }
    const command = mods.ctrl || mods.meta
    const current = value()
    const at = safeCaret()

    if (command) {
      switch (key.toLowerCase()) {
        case 'a':
          selectAll()
          return
        case 'c':
          copy()
          return
        case 'x':
          cut()
          return
        case 'v':
          pasteClipboard((text) => insert(text))
          return
        case 'home':
          moveTo(0, mods.shift)
          return
        case 'end':
          moveTo(current.length, mods.shift)
          return
        default:
          break
      }
    }

    if (mods.alt) {
      if (key === 'ArrowLeft') {
        moveTo(previousWord(current, at), mods.shift)
        return
      }
      if (key === 'ArrowRight') {
        moveTo(nextWord(current, at), mods.shift)
        return
      }
    }

    switch (key) {
      case 'Backspace':
        deleteBackward()
        return
      case 'Delete':
        deleteForward()
        return
      case 'ArrowLeft':
        moveTo(hasSelection() && !mods.shift ? selectionStart() : at - 1, mods.shift)
        return
      case 'ArrowRight':
        moveTo(hasSelection() && !mods.shift ? selectionEnd() : at + 1, mods.shift)
        return
      case 'ArrowUp':
        vertical(-1, mods.shift)
        return
      case 'ArrowDown':
        vertical(1, mods.shift)
        return
      case 'Home': {
        if (!multiline()) {
          moveTo(0, mods.shift)
          return
        }
        const lines = splitLines(current)
        moveTo(lines[lineIndexAt(lines, at)].start, mods.shift)
        return
      }
      case 'End': {
        if (!multiline()) {
          moveTo(current.length, mods.shift)
          return
        }
        const lines = splitLines(current)
        moveTo(lines[lineIndexAt(lines, at)].end, mods.shift)
        return
      }
      case 'Enter':
        if (multiline() && !command) {
          if (autoIndent()) {
            const lines = splitLines(current)
            const line = lines[lineIndexAt(lines, at)]
            const indent = line ? /^[ \t]*/.exec(line.text)?.[0] ?? '' : ''
            replaceSelection(`\n${indent}`)
          } else {
            replaceSelection('\n')
          }
        } else {
          props.onSubmit?.()
        }
        return
      case 'Tab':
      case 'Escape':
        return
      default:
        break
    }

    if (key.length === 1 && !mods.alt) insert(key)
  }

  createEffect(() => {
    props.onCaretChange?.(safeCaret())
  })

  const label = (): string => read(props.ariaLabel, read(props.placeholder, 'Text field'))
  const rows = (): number => Math.max(1, read(props.rows, 1))
  const lineHeight = (): number => read(props.lineHeight, LINE_HEIGHT)
  const caretColor = (): string => read(props.caretColor, CARET_COLOR)
  const selectionColor = (): string => read(props.selectionColor, SELECTION_COLOR)

  const caretView = (): SceneNode =>
    jsx('div', {
      style: {
        width: 2,
        height: Math.max(10, lineHeight() - 2),
        borderRadius: 1,
        backgroundColor: caretColor(),
      },
    })

  const preeditView = (): SceneNode[] =>
    preedit() === ''
      ? []
      : [
          jsx(
            'span',
            {
              style: {
                color: caretColor(),
              },
            },
            preedit()
          ),
        ]

  const renderLine = (line: Line, index: number): SceneNode => {
    const start = selectionStart()
    const end = selectionEnd()
    const caretAt = focused() ? safeCaret() : null
    const localStart = clamp(start - line.start, 0, line.text.length)
    const localEnd = clamp(end - line.start, 0, line.text.length)
    const localCaret =
      caretAt !== null && caretAt >= line.start && caretAt <= line.end
        ? caretAt - line.start
        : null
    const runs: SceneNode[] = []
    const tokens = props.highlightLine?.(line.text, index) ?? []

    const text = (from: number, to: number, selected: boolean): void => {
      let cursor = from
      while (cursor < to) {
        const token = tokens.find(
          (candidate) => cursor >= candidate.start && cursor < candidate.end
        )
        let end = to
        if (token) {
          end = Math.min(to, token.end)
        } else {
          const next = tokens
            .map((candidate) => candidate.start)
            .filter((start) => start > cursor)
            .sort((a, b) => a - b)[0]
          if (next !== undefined) end = Math.min(to, next)
        }
        if (end <= cursor) end = to
        const base: Record<string, unknown> = selected
          ? { backgroundColor: selectionColor() }
          : token?.backgroundColor
            ? { backgroundColor: token.backgroundColor }
            : {}
        if (!wrap()) base.whiteSpace = 'nowrap'
        else {
          base.flexShrink = 1
          base.minWidth = 0
        }
        if (token?.color) base.color = token.color
        if (token?.fontWeight) base.fontWeight = token.fontWeight
        runs.push(jsx('span', { style: base }, line.text.slice(cursor, end)))
        cursor = end
      }
    }

    text(0, localStart, false)
    if (localCaret === localStart) {
      runs.push(caretView())
      runs.push(...preeditView())
    }
    text(localStart, localEnd, true)
    if (localCaret === localEnd && localEnd !== localStart) {
      runs.push(caretView())
      runs.push(...preeditView())
    }
    text(localEnd, line.text.length, false)

    return jsx(
      'div',
      {
        key: `line-${index}`,
        style: {
          width: '100%',
          flexDirection: 'row',
          alignItems: 'center',
          flexShrink: 0,
          justifyContent:
            read(props.textAlign, 'left') === 'center'
              ? 'center'
              : read(props.textAlign, 'left') === 'right'
                ? 'flex-end'
                : 'flex-start',
          minHeight: lineHeight(),
          ...(wrap()
            ? {}
            : { height: lineHeight(), overflow: 'hidden' }),
          ...(props.lineStyle?.(index) ?? {}),
        },
      },
      ...runs
    )
  }

  return jsx(
    'div',
    {
      style: () => {
        const padding = read(props.padding, 8)
        const background = read(props.backgroundColor, '')
        return {
          width: read(props.width, 240),
          height: read(props.height, undefined),
          minHeight:
            read(props.height, 0) ||
            rows() * lineHeight() + padding * 2,
          padding,
          flexDirection: 'column',
          justifyContent: multiline() ? 'flex-start' : 'center',
          backgroundColor:
            background !== ''
              ? background
              : focused()
                ? '#151515'
                : '#111111',
          borderRadius: read(props.borderRadius, 8),
          borderWidth: read(props.borderWidth, 0),
          borderColor: read(props.borderColor, 'transparent'),
          color: read(props.color, '#ededed'),
          fontSize: read(props.fontSize, 14),
          fontWeight: read(props.fontWeight, 400),
          fontStyle: read(props.fontStyle, 'normal'),
          fontFamily: read(props.fontFamily, undefined),
          textAlign: read(props.textAlign, 'left'),
          opacity: disabled() ? 0.5 : 1,
        }
      },
      onKeyDown,
      onText,
      onTab,
      onFocus: () => {
        setFocused(true)
        const placement = read(props.caretOnFocus, 'start')
        if (placement === 'select') selectAll()
        else if (placement === 'end') collapse(value().length)
        props.onFocus?.()
      },
      onBlur: () => {
        setFocused(false)
        setAnchor(safeCaret())
        props.onBlur?.()
      },
      id: props.id,
      role: 'textbox',
      'aria-label': () => label(),
      'aria-multiline': () => (multiline() ? 'true' : 'false'),
      'aria-disabled': () => (disabled() ? 'true' : 'false'),
      tabIndex: 0,
    },
    dynamic(() => {
      const current = value()
      if (current === '') {
        const nodes: SceneNode[] = []
        if (focused()) {
          nodes.push(caretView())
          nodes.push(...preeditView())
        }
        nodes.push(
          jsx(
            'span',
            { style: { color: read(props.placeholderColor, '#666666') } },
            read(props.placeholder, '')
          )
        )
        return jsx(
          'div',
          {
            style: {
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: lineHeight,
            },
          },
          ...nodes
        )
      }
      return splitLines(current).map((line, index) => renderLine(line, index))
    })
  )
}
