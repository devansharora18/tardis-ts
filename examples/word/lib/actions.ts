import { writeClipboard } from '@devansharora18/tardis-ts/scene'
import { htmlText, htmlToMarkdown, markdownToHtml } from './html'
import { STORAGE_KEY, type Doc } from './model'
import {
  active,
  activeId,
  docs,
  setActiveId,
  setDocs,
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
  persist(
    docs().map((doc) =>
      doc.id === activeId()
        ? { ...doc, html, content: htmlToMarkdown(html) }
        : doc
    ),
    'Saved locally'
  )
}

export function selectDoc(id: string): void {
  setActiveId(id)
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
  }
  persist([...docs(), doc], 'New document created')
  setActiveId(id)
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
