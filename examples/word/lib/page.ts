import { resolvedBlockStyle } from './blocks'
import { PAGE_WIDTH } from './model'
import { parseMarkdown } from './markdown'
import { active, bodySize, margin, setMeasuredPage, spacing } from './state'

export function pageHeight(): number {
  const doc = active()
  const width = PAGE_WIDTH - margin() * 2 - 40
  let height = margin() * 2 + 2 + 44
  if (doc.blocks.length > 0) {
    for (const block of doc.blocks) {
      const style = resolvedBlockStyle(block)
      if (block.type === 'table') {
        height += (block.rows?.length ?? 0) * 29 + 20
        continue
      }
      if (block.type === 'rule') {
        height += 29
        continue
      }
      if (block.type === 'code') {
        height += block.text.split('\n').length * style.lineHeight + 26
        continue
      }
      const charWidth = Math.max(5, style.size * 0.52)
      const charsPerLine = Math.max(8, Math.floor(width / charWidth))
      const lines = Math.max(1, Math.ceil(block.text.length / charsPerLine))
      const lineHeight =
        block.type === 'p' || block.type === 'li' || block.type === 'quote'
          ? Math.round(style.size * 1.5 * spacing())
          : style.lineHeight
      height += lines * lineHeight + style.marginTop + style.marginBottom
    }
  } else {
    const body = Math.round(bodySize() * 1.5 * spacing())
    const lines = (text: string, averageChar: number): number =>
      Math.max(1, Math.ceil(text.length / Math.max(8, Math.floor(width / averageChar))))
    for (const block of parseMarkdown(doc.content)) {
      if (block.type === 'h1') height += lines(block.text, 16) * 38 + 12
      else if (block.type === 'h2') height += lines(block.text, 11.5) * 29 + 23
      else if (block.type === 'h3') height += lines(block.text, 9) * 24 + 17
      else if (block.type === 'li') height += lines(block.text, 8) * body + 6
      else if (block.type === 'quote') height += lines(block.text, 8) * body + 24
      else if (block.type === 'code') height += block.text.split('\n').length * 18 + 26
      else if (block.type === 'table') height += (block.rows?.length ?? 0) * 29 + 20
      else if (block.type === 'rule') height += 29
      else height += lines(block.text, 8) * body + 8
    }
  }
  return Math.max(760, Math.round(height * 1.2))
}

export function measurePage(): void {
  if (typeof document === 'undefined') return
  queueMicrotask(() => {
    const page = document.querySelector('[aria-label="Document page"]')
    if (page instanceof HTMLElement) setMeasuredPage(page.offsetHeight)
  })
}
