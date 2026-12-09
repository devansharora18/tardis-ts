import {
  clearBlockStyle,
  formatBlockCommand,
  insertNativeBlock,
  nativeApply,
  redoNativeBlocks,
  undoNativeBlocks,
  updateBlockStyle,
} from './actions'
import { htmlText, legacyFontSize, sizeFromLevel } from './html'
import { setFormatState, setRichReady, type RichFormat } from './state'

let editor: HTMLDivElement | null = null
let savedRange: Range | null = null
let sync: (() => void) | null = null

function rgbToHex(value: string): string {
  const match = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(value)
  if (!match) return value
  return (
    '#' +
    [match[1], match[2], match[3]]
      .map((part) => Number(part).toString(16).padStart(2, '0'))
      .join('')
  )
}

function familyName(value: string): string {
  const lower = value.toLowerCase()
  if (lower.includes('courier')) return 'Courier New'
  if (lower.includes('arial') || lower.includes('sans')) return 'Arial'
  return 'Georgia'
}

export function queryFormat(): void {
  if (!editor) return
  const selection = document.getSelection()
  if (!selection || selection.rangeCount === 0) return
  const range = selection.getRangeAt(0)
  if (!editor.contains(range.commonAncestorContainer)) return
  const element =
    range.startContainer instanceof HTMLElement
      ? range.startContainer
      : range.startContainer.parentElement
  const computed = element ? getComputedStyle(element) : null
  const state: RichFormat = {
    bold:
      document.queryCommandState('bold') ||
      (computed ? Number(computed.fontWeight) >= 600 : false),
    italic:
      document.queryCommandState('italic') ||
      (computed ? computed.fontStyle === 'italic' : false),
    underline:
      document.queryCommandState('underline') ||
      (computed ? computed.textDecorationLine.includes('underline') : false),
    align: document.queryCommandState('justifyCenter')
      ? 'center'
      : document.queryCommandState('justifyRight')
        ? 'right'
        : 'left',
    family: computed ? familyName(computed.fontFamily) : 'Georgia',
    size: computed ? Math.round(Number.parseFloat(computed.fontSize)) : 16,
    color: computed ? rgbToHex(computed.color) : '#201f1e',
  }
  setFormatState(state)
}

function restoreSelection(): void {
  if (!editor) return
  editor.focus({ preventScroll: true })
  if (!savedRange) return
  const selection = document.getSelection()
  if (!selection) return
  selection.removeAllRanges()
  selection.addRange(savedRange)
}

function normalizeFonts(): void {
  if (!editor) return
  for (let pass = 0; pass < 4; pass += 1) {
    const fonts = Array.from(editor.querySelectorAll('font'))
    if (fonts.length === 0) break
    for (const font of fonts) {
      const span = document.createElement('span')
      const face = font.getAttribute('face')
      const color = font.getAttribute('color')
      const size = font.getAttribute('size')
      if (face) span.style.fontFamily = face
      if (color) span.style.color = color
      if (size) span.style.fontSize = `${sizeFromLevel(size)}px`
      while (font.firstChild) span.appendChild(font.firstChild)
      font.replaceWith(span)
    }
  }
}

function saveSelection(): void {
  if (!editor) return
  const selection = document.getSelection()
  if (!selection || selection.rangeCount === 0) return
  const range = selection.getRangeAt(0)
  if (!editor.contains(range.commonAncestorContainer)) return
  savedRange = range.cloneRange()
}

function afterCommand(): void {
  normalizeFonts()
  saveSelection()
  queryFormat()
  sync?.()
}

export function attachRichEditor(
  element: HTMLDivElement,
  onSync: () => void
): void {
  editor = element
  sync = onSync
  savedRange = null
  setRichReady(true)
}

export function detachRichEditor(element: HTMLDivElement): void {
  if (editor !== element) return
  editor = null
  sync = null
  savedRange = null
  setRichReady(false)
}

export function richSelectionChanged(): void {
  saveSelection()
  queryFormat()
}

export function richCommand(
  command: string,
  value?: string,
  css = false
): boolean {
  if (!editor) {
    if (command === 'undo') {
      undoNativeBlocks()
      return true
    }
    if (command === 'redo') {
      redoNativeBlocks()
      return true
    }
    return formatBlockCommand(command, value)
  }
  restoreSelection()
  document.execCommand('styleWithCSS', false, css ? 'true' : 'false')
  const applied = document.execCommand(command, false, value)
  afterCommand()
  return applied
}

function styleSelection(styles: Record<string, string>): boolean {
  if (!editor) return false
  restoreSelection()
  const selection = document.getSelection()
  if (!selection || selection.rangeCount === 0) return false
  const range = selection.getRangeAt(0)
  if (range.collapsed) return false
  const span = document.createElement('span')
  for (const [key, value] of Object.entries(styles)) {
    span.style.setProperty(key, value)
  }
  span.appendChild(range.extractContents())
  range.insertNode(span)
  const next = document.createRange()
  next.selectNodeContents(span)
  selection.removeAllRanges()
  selection.addRange(next)
  afterCommand()
  return true
}

export function richFamily(family: string): void {
  if (!editor) {
    if (typeof document === 'undefined') nativeApply({ family })
    else updateBlockStyle({ family })
    return
  }
  if (styleSelection({ 'font-family': family })) return
  richCommand('fontName', family, true)
}

export function richSize(size: number): void {
  if (!editor) {
    if (typeof document === 'undefined') nativeApply({ size })
    else updateBlockStyle({ size })
    return
  }
  if (styleSelection({ 'font-size': `${size}px` })) return
  richCommand('fontSize', String(legacyFontSize(size).level), false)
}

export function richColor(color: string): void {
  if (!editor) {
    if (typeof document === 'undefined') nativeApply({ color })
    else updateBlockStyle({ color })
    return
  }
  if (styleSelection({ color })) return
  richCommand('foreColor', color, true)
}

export function richHighlight(color: string): void {
  if (!editor) {
    if (typeof document === 'undefined') nativeApply({ color })
    else updateBlockStyle({ color })
    return
  }
  if (styleSelection({ 'background-color': color })) return
  richCommand('hiliteColor', color, true)
}

export function richLink(url: string): void {
  if (!editor) {
    insertNativeBlock({
      type: 'p',
      text: 'link text',
      style: { color: '#185abd', underline: true },
    })
    return
  }
  restoreSelection()
  const selection = document.getSelection()
  if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
    insertRichHtml(`<a href="${url}">link text</a>`)
    return
  }
  richCommand('createLink', url)
}

export function insertRichHtml(html: string): void {
  if (!editor) {
    const text = htmlText(html)
    if (text) insertNativeBlock({ type: 'p', text })
    return
  }
  restoreSelection()
  document.execCommand('styleWithCSS', false, 'false')
  document.execCommand('insertHTML', false, html)
  afterCommand()
}

const BLOCKS = new Set(['P', 'H1', 'H2', 'H3', 'LI', 'BLOCKQUOTE', 'PRE', 'TABLE'])

function currentBlock(node: Node): HTMLElement | null {
  let element = node instanceof HTMLElement ? node : node.parentElement
  while (element && element !== editor) {
    if (BLOCKS.has(element.tagName)) return element
    element = element.parentElement
  }
  return null
}

function insertBlockHtml(html: string): void {
  if (!editor) return
  restoreSelection()
  const selection = document.getSelection()
  const range =
    selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
  const holder = document.createElement('div')
  holder.innerHTML = html
  const nodes = Array.from(holder.childNodes)
  if (nodes.length === 0) return
  const block = range ? currentBlock(range.startContainer) : null
  if (block && block.parentNode) {
    let reference: Node = block
    for (const node of nodes) {
      block.parentNode.insertBefore(node, reference.nextSibling)
      reference = node
    }
  } else {
    for (const node of nodes) editor.appendChild(node)
  }
  const last = nodes[nodes.length - 1] as HTMLElement
  if (selection) {
    const next = document.createRange()
    if (last.tagName === 'P' && last.childNodes.length === 0) {
      next.setStart(last, 0)
    } else {
      next.selectNodeContents(last)
      next.collapse(false)
    }
    selection.removeAllRanges()
    selection.addRange(next)
  }
  afterCommand()
}

export function insertRichTable(): void {
  if (!editor) {
    insertNativeBlock({
      type: 'table',
      text: '',
      rows: [
        ['Column', 'Value', 'Notes'],
        ['Revenue', '0', ''],
        ['Margin', '0%', ''],
      ],
    })
    return
  }
  insertBlockHtml(
    '<table><thead><tr><th>Column</th><th>Value</th><th>Notes</th></tr></thead>' +
      '<tbody><tr><td>Revenue</td><td>0</td><td></td></tr>' +
      '<tr><td>Margin</td><td>0%</td><td></td></tr></tbody></table><p><br></p>'
  )
}

export function insertRichCode(): void {
  if (!editor) {
    insertNativeBlock({ type: 'code', text: 'code' })
    return
  }
  insertBlockHtml('<pre><code>code</code></pre><p><br></p>')
}

export function insertRichDivider(): void {
  if (!editor) {
    insertNativeBlock({ type: 'rule', text: '' })
    return
  }
  insertBlockHtml('<hr><p><br></p>')
}

export function richUndo(): void {
  richCommand('undo')
}

export function richRedo(): void {
  richCommand('redo')
}

export function richClear(): void {
  richCommand('removeFormat')
}

export function richText(): string {
  return editor ? htmlText(editor.innerHTML) : ''
}

export function isRichEditor(): boolean {
  return editor !== null
}
