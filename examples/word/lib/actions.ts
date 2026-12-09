import { writeClipboard } from '@devansharora18/tardis-ts/scene'
import { htmlText, htmlToMarkdown, markdownToHtml } from './html'
import { resolvedBlockStyle } from './blocks'
import {
  STORAGE_KEY,
  blocksFromMarkdown,
  blocksToHtml,
  blocksToMarkdown,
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
  setActiveBlock,
  setActiveId,
  setBlockVersion,
  setDocs,
  setFormatState,
  setStatus,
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
  const index = activeBlock()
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
  setStatus('Redo')
}

export function selectDoc(id: string): void {
  setActiveId(id)
  setActiveBlock(null)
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
