import { focusNode, writeClipboard } from '@devansharora18/tardis-ts/scene'
import { STORAGE_KEY, type Doc } from './model'
import {
  active,
  activeId,
  caret,
  docs,
  setActiveId,
  setCaret,
  setDocs,
  setSourceOpen,
  setStatus,
  sourceOpen,
  sourceRef,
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

export function update(content: string): void {
  persist(
    docs().map((doc) => (doc.id === activeId() ? { ...doc, content } : doc)),
    'Saved locally'
  )
}

export function selectDoc(id: string): void {
  setActiveId(id)
  setCaret(0)
  const doc = docs().find((entry) => entry.id === id)
  setStatus(doc ? `Opened ${doc.title}` : 'Document selected')
}

export function newDoc(): void {
  const id = `doc-${Date.now()}`
  const doc: Doc = { id, title: 'Untitled.md', content: '# Untitled\n\nStart writing…' }
  persist([...docs(), doc], 'New document created')
  setActiveId(id)
  setCaret(0)
  setSourceOpen(true)
}

export function removeDoc(id: string): void {
  if (docs().length === 1) {
    setStatus('The last document cannot be deleted')
    return
  }
  const next = docs().filter((doc) => doc.id !== id)
  persist(next, 'Document deleted')
  if (activeId() === id) setActiveId(next[0]!.id)
}

// A formatting command needs the source pane open. Open it, focus the editor
// and carry on in the same click instead of asking for a second one.
export function ensureSource(): boolean {
  if (sourceOpen()) return true
  setSourceOpen(true)
  queueMicrotask(() => {
    if (sourceRef.node) focusNode(sourceRef.node.id)
  })
  return true
}

export function insertAtCaret(text: string): void {
  if (!ensureSource()) return
  const doc = active()
  // With no caret yet, append at the end so the marker is easy to find.
  const at = caret() > 0 ? Math.min(caret(), doc.content.length) : doc.content.length
  update(doc.content.slice(0, at) + text + doc.content.slice(at))
  setCaret(at + text.length)
}

export function wrapAtCaret(marker: string, placeholder: string): void {
  insertAtCaret(`${marker}${placeholder}${marker}`)
  setStatus('Replace the placeholder text')
}

export function currentLine(): { start: number; end: number; text: string } {
  const text = active().content
  const at = Math.min(caret(), text.length)
  const start = text.lastIndexOf('\n', Math.max(0, at - 1)) + 1
  const next = text.indexOf('\n', at)
  const end = next === -1 ? text.length : next
  return { start, end, text: text.slice(start, end) }
}

export function applyLinePrefix(prefix: string): void {
  if (!ensureSource()) return
  const doc = active()
  const line = currentLine()
  const bare = line.text.replace(/^(#{1,3}\s+|[-*+]\s+|\d+\.\s+|>\s?)/, '')
  const next =
    doc.content.slice(0, line.start) +
    prefix +
    bare +
    doc.content.slice(line.end)
  update(next)
  setCaret(line.start + prefix.length)
  setStatus(prefix === '' ? 'Normal style applied' : `${prefix.trim()} style applied`)
}

export function insertBlock(text: string): void {
  insertAtCaret(`\n\n${text}\n\n`)
  setStatus('Block inserted')
}

export function activeStyle(): string {
  const line = currentLine().text
  if (/^###\s/.test(line)) return 'h3'
  if (/^##\s/.test(line)) return 'h2'
  if (/^#\s/.test(line)) return 'h1'
  return 'normal'
}

export function copyAll(): void {
  writeClipboard(active().content)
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
  writeClipboard(doc.content)
  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a')
    anchor.href = `data:text/markdown;charset=utf-8,${encodeURIComponent(doc.content)}`
    anchor.download = doc.title
    anchor.click()
  }
  setStatus('Exported markdown')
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
