import { PAGE_WIDTH } from './model'
import { parseMarkdown } from './markdown'
import { active, bodySize, margin, setMeasuredPage, spacing } from './state'

export function pageHeight(): number {
  const blocks = parseMarkdown(active().content)
  const body = Math.round(bodySize() * 1.5 * spacing())
  const width = PAGE_WIDTH - margin() * 2 - 2
  const lines = (text: string, averageChar: number): number =>
    Math.max(1, Math.ceil(text.length / Math.max(8, Math.floor(width / averageChar))))
  let height = margin() * 2 + 2 + 44
  for (const block of blocks) {
    if (block.type === 'h1') height += lines(block.text, 16) * 38 + 12
    else if (block.type === 'h2') height += lines(block.text, 11.5) * 29 + 23
    else if (block.type === 'h3') height += lines(block.text, 9) * 24 + 17
    else if (block.type === 'li') height += lines(block.text, 8) * body + 6
    else if (block.type === 'quote') height += lines(block.text, 8) * body + 24
    else if (block.type === 'code') height += (block.text.split('\n').length) * 18 + 26
    else if (block.type === 'table') height += (block.rows?.length ?? 0) * 29 + 20
    else if (block.type === 'rule') height += 29
    else height += lines(block.text, 8) * body + 8
  }
  // Wrapping is approximate; the extra fifth keeps the last lines reachable,
  // which is what a hidden bottom edge cost the reader before.
  return Math.max(760, Math.round(height * 1.2))
}

export function measurePage(): void {
  if (typeof document === 'undefined') return
  queueMicrotask(() => {
    const page = document.querySelector('[aria-label="Document page"]')
    if (page instanceof HTMLElement) setMeasuredPage(page.offsetHeight)
  })
}
