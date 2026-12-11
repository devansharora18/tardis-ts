// Editable rich text built on the native RichText scene node.
//
// The component owns no document state: the caller passes runs, caret, and
// anchor, and receives new values through onChange/onSelection. Pointer offsets
// and vertical/line movement come from the native host's shaped buffer.

import { jsx } from './jsx'
import { useEffect } from './hooks'
import { pasteClipboard, writeClipboard } from './clipboard'
import { focusNode } from './render'
import type { RichRun, SceneEvent, SceneNode, Style } from './types'

type MaybeGetter<T> = T | (() => T)

/**
 * interface exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { RichTextEditorProps } from '@devansharora18/tardis-ts'
 */
export interface RichTextEditorProps {
  /** Styled runs. The caller owns this state. */
  runs: MaybeGetter<RichRun[]>
  /** Caret offset in UTF-16 code units. */
  caret?: MaybeGetter<number>
  /** Selection anchor, or the caret offset for a collapsed selection. */
  anchor?: MaybeGetter<number>
  /** Draw the caret only while true. */
  focused?: MaybeGetter<boolean>
  /** Called with new runs and selection after every edit. */
  onChange: (runs: RichRun[], caret: number, anchor: number) => void
  /** Called when only the selection moves. */
  onSelection?: (caret: number, anchor: number) => void
  /** Focus gained. */
  onFocus?: () => void
  /** Focus lost. */
  onBlur?: () => void
  /** Enter pressed; `offset` is the caret. */
  onSplit?: (offset: number) => void
  /** Backspace at the start or Delete at the end of a block. */
  onMerge?: (direction: 'back' | 'forward') => void
  /** Arrow key that leaves the current line. */
  onNavigate?: (direction: 'up' | 'down' | 'left' | 'right') => void
  /** Host command such as `copy` or `paste`. */
  onCommand?: (command: string) => void
  /** Ctrl/Cmd+Z. */
  onUndo?: () => void
  /** Ctrl/Cmd+Shift+Z or Ctrl+Y. */
  onRedo?: () => void
  /** Tab pressed; prevent the default to keep focus. */
  onTab?: (event: SceneEvent) => void
  /** Receives the scene id once the node exists, for programmatic focus. */
  onNode?: (id: number) => void
  /** Insert a newline instead of splitting the block. */
  multiline?: MaybeGetter<boolean>
  /** Style for newly typed text, overriding the run at the caret. */
  typingStyle?: MaybeGetter<Partial<RichRun>>
  /** Container style. */
  style?: MaybeGetter<Style>
  /** Accessible name for the editable region. */
  ariaLabel?: MaybeGetter<string>
  /** Selection background. */
  selectionColor?: string
  /** Caret color. */
  caretColor?: string
  /** Tab order. */
  tabIndex?: number
}

function readValue<T>(value: MaybeGetter<T> | undefined, fallback: T): T {
  let current: unknown = value
  while (typeof current === 'function') current = (current as () => unknown)()
  if (current === undefined || current === null) return fallback
  return current as T
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { runsText } from '@devansharora18/tardis-ts'
 */
/**
 * Concatenate the text of every run.
 *
 * @param runs Runs to read.
 */
export function runsText(runs: readonly RichRun[]): string {
  return runs.map((run) => run.text).join('')
}

function sameStyle(a: RichRun, b: RichRun): boolean {
  return (
    a.bold === b.bold &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.family === b.family &&
    a.size === b.size &&
    a.color === b.color
  )
}

function mergeRuns(runs: RichRun[]): RichRun[] {
  const out: RichRun[] = []
  for (const run of runs) {
    if (run.text === '') continue
    const previous = out[out.length - 1]
    if (previous && sameStyle(previous, run)) previous.text += run.text
    else out.push({ ...run })
  }
  return out
}

/** Slice a run list at UTF-16 offsets and keep the run styles. */
/**
 * Copy the runs between two UTF-16 offsets.
 *
 * @param runs Source runs.
 * @param start First offset to keep.
 * @param end Offset after the last character to keep.
 */
export function sliceRuns(
  runs: readonly RichRun[],
  start: number,
  end: number
): RichRun[] {
  const out: RichRun[] = []
  let cursor = 0
  for (const run of runs) {
    const runStart = cursor
    const runEnd = cursor + run.text.length
    const from = Math.max(start, runStart)
    const to = Math.min(end, runEnd)
    if (from < to) {
      out.push({ ...run, text: run.text.slice(from - runStart, to - runStart) })
    }
    cursor = runEnd
  }
  return mergeRuns(out)
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { insertText } from '@devansharora18/tardis-ts'
 */
/**
 * Replace a UTF-16 range with new text.
 *
 * @param runs Source runs.
 * @param start First replaced offset.
 * @param end Offset after the last replaced character.
 * @param text Text to insert.
 * @param style Style for the inserted run.
 */
export function insertText(
  runs: readonly RichRun[],
  start: number,
  end: number,
  text: string,
  style: Partial<RichRun> = {}
): RichRun[] {
  if (text === '') return deleteRange(runs, start, end)
  return mergeRuns([
    ...sliceRuns(runs, 0, start),
    { ...style, text },
    ...sliceRuns(runs, end, runsText(runs).length),
  ])
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { deleteRange } from '@devansharora18/tardis-ts'
 */
/**
 * Remove a UTF-16 range and merge the neighbors.
 *
 * @param runs Source runs.
 * @param start First removed offset.
 * @param end Offset after the last removed character.
 */
export function deleteRange(
  runs: readonly RichRun[],
  start: number,
  end: number
): RichRun[] {
  if (start >= end) return mergeRuns(runs.map((run) => ({ ...run })))
  return mergeRuns([
    ...sliceRuns(runs, 0, start),
    ...sliceRuns(runs, end, runsText(runs).length),
  ])
}

/** Apply a mark to a selected range; text outside it keeps its style. */
/**
 * Apply a style patch to one UTF-16 range and merge adjacent equal runs.
 *
 * @param runs Current runs.
 * @param start UTF-16 offset of the first character.
 * @param end UTF-16 offset after the last character.
 * @param patch Style fields to set on the range.
 */
export function applyMark(
  runs: readonly RichRun[],
  start: number,
  end: number,
  patch: Partial<RichRun>
): RichRun[] {
  if (start >= end) return mergeRuns(runs.map((run) => ({ ...run })))
  const out: RichRun[] = []
  let cursor = 0
  for (const run of runs) {
    const runStart = cursor
    const runEnd = cursor + run.text.length
    const from = Math.max(start, runStart)
    const to = Math.min(end, runEnd)
    if (from >= to) {
      out.push({ ...run })
    } else {
      if (from > runStart) out.push({ ...run, text: run.text.slice(0, from - runStart) })
      out.push({ ...run, ...patch, text: run.text.slice(from - runStart, to - runStart) })
      if (to < runEnd) out.push({ ...run, text: run.text.slice(to - runStart) })
    }
    cursor = runEnd
  }
  return mergeRuns(out)
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { styleAt } from '@devansharora18/tardis-ts'
 */
/**
 * Read the style at one offset.
 *
 * @param runs Source runs.
 * @param offset UTF-16 caret offset.
 */
export function styleAt(
  runs: readonly RichRun[],
  offset: number
): Partial<RichRun> {
  let cursor = 0
  let previous: RichRun | null = null
  for (const run of runs) {
    const end = cursor + run.text.length
    if (offset > cursor && offset < end) return { ...run, text: undefined }
    if (offset === cursor) {
      return { ...(previous ?? run), text: undefined }
    }
    if (offset === end) previous = run
    cursor = end
  }
  if (previous) return { ...previous, text: undefined }
  const first = runs[0]
  return first ? { ...first, text: undefined } : {}
}

function previousChar(text: string, offset: number): number {
  if (offset <= 0) return 0
  const code = text.charCodeAt(offset - 1)
  if (code >= 0xdc00 && code <= 0xdfff && offset >= 2) {
    const high = text.charCodeAt(offset - 2)
    if (high >= 0xd800 && high <= 0xdbff) return offset - 2
  }
  return offset - 1
}

function nextChar(text: string, offset: number): number {
  if (offset >= text.length) return text.length
  const code = text.charCodeAt(offset)
  if (code >= 0xd800 && code <= 0xdbff && offset + 1 < text.length) {
    const low = text.charCodeAt(offset + 1)
    if (low >= 0xdc00 && low <= 0xdfff) return offset + 2
  }
  return offset + 1
}

function isWordChar(char: string): boolean {
  return /[\p{L}\p{N}_]/u.test(char)
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { wordStart } from '@devansharora18/tardis-ts'
 */
/**
 * Find the start of the word before an offset.
 *
 * @param text Plain text.
 * @param offset UTF-16 caret offset.
 */
export function wordStart(text: string, offset: number): number {
  let index = clamp(offset, 0, text.length)
  while (index > 0 && !isWordChar(text[index - 1] ?? '')) index -= 1
  while (index > 0 && isWordChar(text[index - 1] ?? '')) index -= 1
  return index
}

/**
 * function exported from `@devansharora18/tardis-ts`.
 *
 * @example
 * import { wordEnd } from '@devansharora18/tardis-ts'
 */
/**
 * Find the end of the word at an offset.
 *
 * @param text Plain text.
 * @param offset UTF-16 caret offset.
 */
export function wordEnd(text: string, offset: number): number {
  let index = clamp(offset, 0, text.length)
  while (index < text.length && !isWordChar(text[index] ?? '')) index += 1
  while (index < text.length && isWordChar(text[index] ?? '')) index += 1
  return index
}

function wordRange(text: string, offset: number): [number, number] {
  return [wordStart(text, offset), wordEnd(text, offset)]
}

/** Word at a collapsed caret, or an empty range on whitespace. */
/**
 * Find the word range around an offset.
 *
 * @param text Plain text.
 * @param offset UTF-16 caret offset.
 */
export function wordRangeAt(text: string, offset: number): [number, number] {
  const at = offset < text.length ? text[offset] : ''
  const before = offset > 0 ? text[offset - 1] : ''
  if (!isWordChar(at ?? '') && !isWordChar(before ?? '')) return [offset, offset]
  if (isWordChar(at ?? '')) {
    let start = offset
    while (start > 0 && isWordChar(text[start - 1] ?? '')) start -= 1
    let end = offset
    while (end < text.length && isWordChar(text[end] ?? '')) end += 1
    return [start, end]
  }
  let start = offset
  while (start > 0 && isWordChar(text[start - 1] ?? '')) start -= 1
  return [start, offset]
}

interface TextQuery {
  offset?: number | null
  error?: string
}

function textQuery(request: Record<string, unknown>): number | null {
  const globals = globalThis as unknown as Record<string, unknown>
  const query = globals['__tardis_ts_text_query']
  if (typeof query !== 'function') return null
  try {
    const result = JSON.parse(
      (query as (json: string) => string)(JSON.stringify(request))
    ) as TextQuery
    return typeof result.offset === 'number' ? result.offset : null
  } catch {
    return null
  }
}

/**
 * Edit styled text runs with a caret and selection.
 *
 * @example
 * import { RichTextEditor } from '@devansharora18/tardis-ts'
 */
export function RichTextEditor(props: RichTextEditorProps): SceneNode {
  let richNode: SceneNode | null = null
  let dragAnchor: number | null = null
  let dragNode: number | null = null

  const text = (): string => runsText(readValue(props.runs, []))
  const caret = (): number => clamp(readValue(props.caret, 0), 0, text().length)
  const anchor = (): number => clamp(readValue(props.anchor, caret()), 0, text().length)
  const focused = (): boolean => readValue(props.focused, false)
  const selection = (): Record<string, unknown> => ({
    anchor: anchor(),
    caret: caret(),
    focused: focused(),
    ...(props.selectionColor ? { selectionColor: props.selectionColor } : {}),
    ...(props.caretColor ? { caretColor: props.caretColor } : {}),
  })
  const setSelection = (nextCaret: number, nextAnchor: number): void => {
    const at = clamp(nextCaret, 0, text().length)
    props.onSelection?.(at, clamp(nextAnchor, 0, text().length))
  }
  const commit = (next: RichRun[], nextCaret: number): void => {
    const at = clamp(nextCaret, 0, runsText(next).length)
    props.onChange(next, at, at)
    props.onSelection?.(at, at)
  }
  const style = (): Style => {
    const value = readValue(props.style, {} as Style)
    return { ...value }
  }

  const onPointerDown = (event: SceneEvent): void => {
    if (typeof event.textOffset !== 'number') return
    dragAnchor = event.textOffset
    dragNode = event.node ?? null
    setSelection(event.textOffset, event.textOffset)
  }
  const onPointerMove = (event: SceneEvent): void => {
    if (dragAnchor === null || typeof event.textOffset !== 'number') return
    if (dragNode !== null && event.node !== dragNode) return
    setSelection(event.textOffset, dragAnchor)
  }
  const onPointerUp = (): void => {
    dragAnchor = null
    dragNode = null
  }
  const onDoubleClick = (event: SceneEvent): void => {
    if (typeof event.textOffset !== 'number') return
    const [start, end] = wordRange(text(), event.textOffset)
    props.onSelection?.(start, end)
  }

  const onKeyDown = (event: SceneEvent): void => {
    if (event.composing) return
    const key = event.key ?? ''
    const mods = event.mods ?? { ctrl: false, shift: false, alt: false, meta: false }
    const mod = mods.ctrl || mods.meta
    const current = readValue(props.runs, [])
    const value = runsText(current)
    const start = Math.min(caret(), anchor())
    const end = Math.max(caret(), anchor())
    const extend = mods.shift
    const moveTo = (next: number): void => {
      const at = clamp(next, 0, value.length)
      props.onSelection?.(at, extend ? anchor() : at)
    }

    if (mod && !mods.alt) {
      const lower = key.toLowerCase()
      if (lower === 'a') {
        props.onSelection?.(0, value.length)
        return
      }
      if (lower === 'z') {
        props.onUndo?.()
        return
      }
      if (lower === 'y') {
        props.onRedo?.()
        return
      }
      if (lower === 'b' || lower === 'i' || lower === 'u') {
        props.onCommand?.(lower)
        return
      }
      if (lower === 'c') {
        writeClipboard(value.slice(start, end))
        return
      }
      if (lower === 'x') {
        writeClipboard(value.slice(start, end))
        commit(deleteRange(current, start, end), start)
        return
      }
      if (lower === 'v') {
        pasteClipboard((text) => {
          if (!text) return
          const style = { ...styleAt(current, start), ...readValue(props.typingStyle, {}) }
          commit(insertText(current, start, end, text, style), start + text.length)
        })
        return
      }
      if (key === 'ArrowLeft') {
        moveTo(wordStart(value, start))
        return
      }
      if (key === 'ArrowRight') {
        moveTo(wordEnd(value, end))
        return
      }
      if (key === 'Home') {
        moveTo(0)
        return
      }
      if (key === 'End') {
        moveTo(value.length)
        return
      }
    }

    if (key === 'ArrowLeft') {
      if (start !== end) moveTo(start)
      else if (start === 0) props.onNavigate?.('left')
      else moveTo(previousChar(value, start))
      return
    }
    if (key === 'ArrowRight') {
      if (start !== end) moveTo(end)
      else if (end === value.length) props.onNavigate?.('right')
      else moveTo(nextChar(value, end))
      return
    }
    if (key === 'Home' || key === 'End') {
      const id = richNode?.id
      const offset = id === undefined ? null : textQuery({
        kind: 'line',
        id,
        offset: key === 'Home' ? start : end,
        edge: key === 'Home' ? 'start' : 'end',
      })
      moveTo(offset ?? (key === 'Home' ? 0 : value.length))
      return
    }
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      const direction = key === 'ArrowUp' ? -1 : 1
      const id = richNode?.id
      const offset = id === undefined ? null : textQuery({
        kind: 'vertical',
        id,
        offset: direction < 0 ? start : end,
        direction,
      })
      const before = direction < 0 ? start : end
      if (offset === null || offset === before) {
        props.onNavigate?.(key === 'ArrowUp' ? 'up' : 'down')
        return
      }
      moveTo(offset)
      return
    }
    if (key === 'Backspace' || key === 'Delete') {
      if (start !== end) {
        commit(deleteRange(current, start, end), start)
        return
      }
      const at = key === 'Backspace' ? start : end
      if (key === 'Backspace' && at === 0) {
        props.onMerge?.('back')
        return
      }
      if (key === 'Delete' && at === value.length) {
        props.onMerge?.('forward')
        return
      }
      const next =
        key === 'Backspace' ? previousChar(value, at) : nextChar(value, at)
      commit(
        deleteRange(current, Math.min(at, next), Math.max(at, next)),
        Math.min(at, next)
      )
      return
    }
    if (key === 'Enter') {
      if (readValue(props.multiline, false)) {
        const style = { ...styleAt(current, start), ...readValue(props.typingStyle, {}) }
        commit(insertText(current, start, end, '\n', style), start + 1)
      } else {
        props.onSplit?.(start)
      }
      return
    }
    if (key === 'Tab') {
      props.onTab?.(event)
      return
    }
    if (key.length === 1 && !mods.ctrl && !mods.meta && !mods.alt) {
      const style = { ...styleAt(current, start), ...readValue(props.typingStyle, {}) }
      commit(insertText(current, start, end, key, style), start + key.length)
    }
  }

  const onText = (event: SceneEvent): void => {
    if (event.composition === 'update') return
    const value = event.text ?? ''
    if (value === '') return
    const current = readValue(props.runs, [])
    const start = event.replace ? 0 : Math.min(caret(), anchor())
    const end = event.replace ? runsText(current).length : Math.max(caret(), anchor())
    const style = { ...styleAt(current, start), ...readValue(props.typingStyle, {}) }
    commit(insertText(current, start, end, value, style), start + value.length)
  }

  useEffect(() => {
    if (richNode && focused()) focusNode(richNode.id)
  }, [])

  richNode = jsx('richText', {
    runs: () => readValue(props.runs, []),
    selection,
    style,
    tabIndex: props.tabIndex ?? 0,
    role: 'textbox',
    'aria-label': readValue(props.ariaLabel, 'Rich text'),
    'aria-multiline': 'true',
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onDoubleClick,
    onKeyDown,
    onText,
    onFocus: () => props.onFocus?.(),
    onBlur: () => props.onBlur?.(),
  })
  props.onNode?.(richNode.id)
  return richNode
}
