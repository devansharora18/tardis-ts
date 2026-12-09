import {
  applyMark,
  sliceRuns,
  styleAt,
  wordRangeAt,
  writeClipboard,
  type RichRun,
} from '@devansharora18/tardis-ts/scene'
import { htmlText, htmlToMarkdown, markdownToHtml } from './html'
import { resolvedBlockStyle } from './blocks'
import {
  STORAGE_KEY,
  blocksFromMarkdown,
  blocksToHtml,
  blocksToMarkdown,
  runsOf,
  runsText,
  type BlockStyle,
  type Doc,
  type NativeBlock,
} from './model'
import {
  active,
  activeBlock,
  activeId,
  blockVersion,
  docs,
  formatState,
  nativeCursor,
  setActiveBlock,
  setActiveId,
  setBlockVersion,
  setDocs,
  setFormatState,
  setNativeCursor,
  setStatus,
  setTypingStyle,
  typingStyle,
} from './state'

export function persist(next: Doc[], message = 'Saved locally'): void {
  setDocs(next)
  try {
    localStorage?.setItem(STORAGE_KEY, JSON.stringify(next))
    setStatus(message)
  } catch {
    setStatus('Memory only — storage is unavailable')
  }
}

export function updateHtml(html: string): void {
  const content = htmlToMarkdown(html)
  persist(
    docs().map((doc) =>
      doc.id === activeId()
        ? { ...doc, html, content, blocks: blocksFromMarkdown(content) }
        : doc
    ),
    'Saved locally'
  )
}

const undoBlocks = new Map<string, NativeBlock[][]>()
const redoBlocks = new Map<string, NativeBlock[][]>()

function cloneBlocks(blocks: NativeBlock[]): NativeBlock[] {
  return JSON.parse(JSON.stringify(blocks)) as NativeBlock[]
}

function pushUndo(id: string, blocks: NativeBlock[]): void {
  const stack = undoBlocks.get(id) ?? []
  stack.push(cloneBlocks(blocks))
  if (stack.length > 50) stack.shift()
  undoBlocks.set(id, stack)
  redoBlocks.delete(id)
}

function persistBlocks(blocks: NativeBlock[], message = 'Saved locally'): void {
  const content = blocksToMarkdown(blocks)
  const html = blocksToHtml(blocks)
  persist(
    docs().map((doc) =>
      doc.id === activeId() ? { ...doc, blocks, content, html } : doc
    ),
    message
  )
}

function defaultFormat(): void {
  setFormatState({
    bold: false,
    italic: false,
    underline: false,
    align: 'left',
    family: 'Georgia',
    size: 16,
    color: '#201f1e',
  })
}

export function focusBlock(index: number): void {
  const block = active().blocks[index]
  if (!block) return
  setActiveBlock(index)
  const style = resolvedBlockStyle(block)
  setFormatState({
    bold: style.bold,
    italic: style.italic,
    underline: style.underline,
    align: style.align,
    family: style.family,
    size: style.size,
    color: style.color,
  })
  if (typeof document === 'undefined') {
    const cursor = nativeCursor()
    setNativeCursor({
      block: index,
      caret: cursor.block === index ? cursor.caret : 0,
      anchor: cursor.block === index ? cursor.anchor : 0,
      focused: true,
    })
  }
}

const lastEdit = new Map<string, number>()

function pushUndoEdit(id: string, blocks: NativeBlock[]): void {
  const now = Date.now()
  if (now - (lastEdit.get(id) ?? 0) > 700) pushUndo(id, blocks)
  lastEdit.set(id, now)
}

export function syncFormatFromCursor(): void {
  const cursor = nativeCursor()
  const block = active().blocks[cursor.block]
  if (!block) return
  const base = resolvedBlockStyle(block)
  const run = styleAt(runsOf(block), cursor.caret)
  const override = typingStyle()
  setFormatState({
    bold: override?.bold ?? run.bold ?? base.bold,
    italic: override?.italic ?? run.italic ?? base.italic,
    underline: override?.underline ?? run.underline ?? base.underline,
    align: base.align,
    family: override?.family ?? run.family ?? base.family,
    size: override?.size ?? run.size ?? base.size,
    color: override?.color ?? run.color ?? base.color,
  })
}

export function updateBlockRuns(
  index: number,
  runs: RichRun[],
  caret: number,
  anchor: number
): void {
  const doc = active()
  const block = doc.blocks[index]
  if (!block) return
  const text = runsText(runs)
  const same =
    block.text === text &&
    JSON.stringify(block.runs ?? []) === JSON.stringify(runs)
  if (!same) {
    pushUndoEdit(doc.id, doc.blocks)
    const blocks = doc.blocks.map((entry, position) =>
      position === index ? { ...entry, runs, text } : entry
    )
    persistBlocks(blocks)
    setBlockVersion(blockVersion() + 1)
  }
  setActiveBlock(index)
  setNativeCursor({ block: index, caret, anchor, focused: true })
  setTypingStyle(null)
  syncFormatFromCursor()
}

export function nativeApply(patch: Partial<RichRun>): boolean {
  const cursor = nativeCursor()
  const block = active().blocks[cursor.block]
  if (!block) return false
  const start = Math.min(cursor.caret, cursor.anchor)
  const end = Math.max(cursor.caret, cursor.anchor)
  if (start === end) {
    const current = runsOf(block)
    const [wordStart, wordEnd] = wordRangeAt(runsText(current), cursor.caret)
    if (wordStart < wordEnd) {
      const runs = applyMark(current, wordStart, wordEnd, patch)
      updateBlockRuns(cursor.block, runs, cursor.caret, cursor.anchor)
      setTypingStyle(patch)
      syncFormatFromCursor()
    } else {
      setFormatState({ ...formatState(), ...patch })
      setTypingStyle(patch)
      setNativeCursor({ ...nativeCursor(), focused: true })
    }
    return true
  }
  const runs = applyMark(runsOf(block), start, end, patch)
  updateBlockRuns(cursor.block, runs, start, end)
  return true
}

function nativeMark(key: 'bold' | 'italic' | 'underline'): boolean {
  const cursor = nativeCursor()
  const block = active().blocks[cursor.block]
  if (!block) return false
  const start = Math.min(cursor.caret, cursor.anchor)
  const base = resolvedBlockStyle(block)
  const run = styleAt(runsOf(block), start)
  return nativeApply({ [key]: !(run[key] ?? base[key]) })
}

export function nativeClearFormat(): boolean {
  const cursor = nativeCursor()
  const block = active().blocks[cursor.block]
  if (!block) return false
  const base = resolvedBlockStyle(block)
  return nativeApply({
    bold: base.bold,
    italic: base.italic,
    underline: base.underline,
    family: base.family,
    size: base.size,
    color: base.color,
  })
}

export function splitNativeBlock(index: number, offset: number): void {
  const doc = active()
  const block = doc.blocks[index]
  if (!block) return
  const runs = runsOf(block)
  const text = runsText(runs)
  const at = Math.max(0, Math.min(offset, text.length))
  const left = sliceRuns(runs, 0, at)
  const right = sliceRuns(runs, at, text.length)
  pushUndo(doc.id, doc.blocks)
  lastEdit.delete(doc.id)
  const nextType = block.type === 'li' ? 'li' : 'p'
  const updated = doc.blocks.map((entry, position) =>
    position === index ? { ...entry, runs: left, text: runsText(left) } : entry
  )
  const next: NativeBlock = {
    type: nextType,
    text: runsText(right),
    runs: right,
    ...(nextType === 'li' ? { marker: '•' } : {}),
  }
  const blocks = [
    ...updated.slice(0, index + 1),
    next,
    ...updated.slice(index + 1),
  ]
  persistBlocks(blocks)
  setBlockVersion(blockVersion() + 1)
  setActiveBlock(index + 1)
  setNativeCursor({ block: index + 1, caret: 0, anchor: 0, focused: true })
}

export function mergeNativeBlock(
  index: number,
  direction: 'back' | 'forward'
): void {
  const doc = active()
  const block = doc.blocks[index]
  const targetIndex = direction === 'back' ? index - 1 : index + 1
  const target = doc.blocks[targetIndex]
  if (!block || !target) return
  if (target.type === 'table' || target.type === 'rule') return
  const left = direction === 'back' ? target : block
  const right = direction === 'back' ? block : target
  const leftRuns = runsOf(left)
  const rightRuns = runsOf(right)
  const caretAt = runsText(leftRuns).length
  const merged = [...leftRuns, ...rightRuns]
  const at = direction === 'back' ? index - 1 : index
  pushUndo(doc.id, doc.blocks)
  lastEdit.delete(doc.id)
  const blocks = doc.blocks
    .filter((_, position) => position !== (direction === 'back' ? index : targetIndex))
    .map((entry, position) =>
      position === at ? { ...entry, runs: merged, text: runsText(merged) } : entry
    )
  persistBlocks(blocks)
  setBlockVersion(blockVersion() + 1)
  setActiveBlock(at)
  setNativeCursor({ block: at, caret: caretAt, anchor: caretAt, focused: true })
}

export function navigateNativeBlock(
  index: number,
  direction: 'up' | 'down' | 'left' | 'right'
): void {
  const blocks = active().blocks
  const delta = direction === 'up' || direction === 'left' ? -1 : 1
  let position = index + delta
  while (position >= 0 && position < blocks.length) {
    const block = blocks[position]
    if (block && block.type !== 'table' && block.type !== 'rule') {
      const at = delta < 0 ? runsText(runsOf(block)).length : 0
      setActiveBlock(position)
      setNativeCursor({ block: position, caret: at, anchor: at, focused: true })
      return
    }
    position += delta
  }
}

export function updateBlock(index: number, text: string): void {
  const doc = active()
  if (!doc.blocks[index] || doc.blocks[index]!.text === text) return
  pushUndo(doc.id, doc.blocks)
  const blocks = doc.blocks.map((block, position) =>
    position === index ? { ...block, text } : block
  )
  persistBlocks(blocks)
}

export function updateBlockStyle(patch: Partial<BlockStyle>): boolean {
  const index = activeBlock()
  if (index === null) {
    setStatus('Click a document block first')
    return false
  }
  const doc = active()
  const block = doc.blocks[index]
  if (!block) return false
  pushUndo(doc.id, doc.blocks)
  const blocks = doc.blocks.map((entry, position) =>
    position === index
      ? { ...entry, style: { ...entry.style, ...patch } }
      : entry
  )
  persistBlocks(blocks)
  focusBlock(index)
  return true
}

export function clearBlockStyle(): boolean {
  const index = activeBlock()
  if (index === null) {
    setStatus('Click a document block first')
    return false
  }
  const doc = active()
  pushUndo(doc.id, doc.blocks)
  const blocks = doc.blocks.map((entry, position) =>
    position === index ? { ...entry, style: undefined } : entry
  )
  persistBlocks(blocks)
  focusBlock(index)
  return true
}

function setBlockType(type: NativeBlock['type'], marker?: string): boolean {
  const index = activeBlock()
  if (index === null) {
    setStatus('Click a document block first')
    return false
  }
  const doc = active()
  const blocks = doc.blocks.map((entry, position) =>
    position === index ? { ...entry, type, marker } : entry
  )
  pushUndo(doc.id, doc.blocks)
  persistBlocks(blocks)
  setBlockVersion(blockVersion() + 1)
  focusBlock(index)
  return true
}

export function formatBlockCommand(command: string, value?: string): boolean {
  if (typeof document === 'undefined') {
    if (command === 'bold' || command === 'italic' || command === 'underline') {
      return nativeMark(command)
    }
    if (command === 'removeFormat') return nativeClearFormat()
  }
  const index =
    activeBlock() ??
    (typeof document === 'undefined' ? nativeCursor().block : null)
  if (index === null) {
    setStatus('Click a document block first')
    return false
  }
  const block = active().blocks[index]!
  const style = resolvedBlockStyle(block)
  if (command === 'bold') return updateBlockStyle({ bold: !style.bold })
  if (command === 'italic') return updateBlockStyle({ italic: !style.italic })
  if (command === 'underline') return updateBlockStyle({ underline: !style.underline })
  if (command === 'justifyLeft') return updateBlockStyle({ align: 'left' })
  if (command === 'justifyCenter') return updateBlockStyle({ align: 'center' })
  if (command === 'justifyRight') return updateBlockStyle({ align: 'right' })
  if (command === 'insertUnorderedList') return setBlockType('li', '•')
  if (command === 'insertOrderedList') return setBlockType('li', '1.')
  if (command === 'removeFormat') return clearBlockStyle()
  if (command === 'formatBlock') {
    const tag = (value ?? '').replace(/[<>]/g, '').toLowerCase()
    if (tag === 'h1' || tag === 'h2' || tag === 'h3' || tag === 'p') {
      return setBlockType(tag)
    }
    if (tag === 'blockquote') return setBlockType('quote')
  }
  return false
}

export function insertNativeBlock(block: NativeBlock): boolean {
  const doc = active()
  const at = activeBlock()
  const index = at === null ? doc.blocks.length : at + 1
  pushUndo(doc.id, doc.blocks)
  const blocks = [...doc.blocks.slice(0, index), block, ...doc.blocks.slice(index)]
  persistBlocks(blocks)
  setActiveBlock(index)
  setBlockVersion(blockVersion() + 1)
  focusBlock(index)
  setNativeCursor({ block: index, caret: 0, anchor: 0, focused: true })
  return true
}

export function undoNativeBlocks(): void {
  const id = activeId()
  const stack = undoBlocks.get(id) ?? []
  const previous = stack.pop()
  if (!previous) {
    setStatus('Nothing to undo')
    return
  }
  const redo = redoBlocks.get(id) ?? []
  redo.push(cloneBlocks(active().blocks))
  redoBlocks.set(id, redo)
  undoBlocks.set(id, stack)
  persistBlocks(previous)
  setBlockVersion(blockVersion() + 1)
  lastEdit.delete(id)
  const cursor = nativeCursor()
  setNativeCursor({ ...cursor, block: Math.min(cursor.block, previous.length - 1), focused: true })
  syncFormatFromCursor()
  setStatus('Undo')
}

export function redoNativeBlocks(): void {
  const id = activeId()
  const stack = redoBlocks.get(id) ?? []
  const next = stack.pop()
  if (!next) {
    setStatus('Nothing to redo')
    return
  }
  const undo = undoBlocks.get(id) ?? []
  undo.push(cloneBlocks(active().blocks))
  undoBlocks.set(id, undo)
  redoBlocks.set(id, stack)
  persistBlocks(next)
  setBlockVersion(blockVersion() + 1)
  lastEdit.delete(id)
  const cursor = nativeCursor()
  setNativeCursor({ ...cursor, block: Math.min(cursor.block, next.length - 1), focused: true })
  syncFormatFromCursor()
  setStatus('Redo')
}

export function selectDoc(id: string): void {
  setActiveId(id)
  setActiveBlock(null)
  setNativeCursor({ block: 0, caret: 0, anchor: 0, focused: false })
  defaultFormat()
  const doc = docs().find((entry) => entry.id === id)
  setStatus(doc ? `Opened ${doc.title}` : 'Document selected')
}

export function newDoc(): void {
  const id = `doc-${Date.now()}`
  const content = '# Untitled\n\nStart writing…'
  const doc: Doc = {
    id,
    title: 'Untitled.docx',
    content,
    html: markdownToHtml(content),
    blocks: blocksFromMarkdown(content),
  }
  persist([...docs(), doc], 'New document created')
  setActiveId(id)
  setActiveBlock(null)
  setNativeCursor({ block: 0, caret: 0, anchor: 0, focused: false })
  defaultFormat()
}

export function removeDoc(id: string): void {
  if (docs().length === 1) {
    setStatus('The last document cannot be deleted')
    return
  }
  const next = docs().filter((doc) => doc.id !== id)
  persist(next, 'Document deleted')
  if (activeId() === id) {
    setActiveId(next[0]!.id)
    setActiveBlock(null)
    defaultFormat()
  }
}

export function copyAll(): void {
  const text = htmlText(active().html)
  writeClipboard(text)
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).catch(() => {})
  }
  setStatus('Document copied')
}

export function save(): void {
  try {
    localStorage?.setItem(STORAGE_KEY, JSON.stringify(docs()))
    setStatus('Saved to this device')
  } catch {
    setStatus('Save is unavailable in this host')
  }
}

export function exportDoc(): void {
  const doc = active()
  const body = `<!doctype html>
<html><head><meta charset="utf-8"><title>${doc.title}</title>
<style>
body { font-family: Georgia, serif; font-size: 16px; line-height: 1.6; color: #262626; }
h1 { font-size: 32px; } h2 { font-size: 23px; color: #185abd; }
table { border-collapse: collapse; } th, td { border: 1px solid #d2d0ce; padding: 5px 7px; }
blockquote { border-left: 2px solid #185abd; padding-left: 14px; color: #605e5c; }
</style></head><body>${doc.html}</body></html>`
  const name = doc.title.replace(/\.docx?$/i, '.doc')
  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a')
    anchor.href = `data:application/msword;charset=utf-8,${encodeURIComponent(body)}`
    anchor.download = name
    anchor.click()
    setStatus('Exported Word document')
  } else {
    writeClipboard(htmlText(doc.html))
    setStatus('Word HTML copied to clipboard')
  }
}

export function printDoc(): void {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print()
    setStatus('Print dialog opened')
  } else {
    setStatus('Printing is available on the web build')
  }
}

export function openLink(url: string): void {
  if (typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener')
    setStatus(`Opened ${url}`)
  } else {
    setStatus(`Link: ${url}`)
  }
}
