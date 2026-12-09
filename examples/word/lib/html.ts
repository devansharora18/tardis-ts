import { parseMarkdown, type Block } from './markdown'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function inlineHtml(text: string): string {
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|<u>[^<]+<\/u>)/g
  const parts: string[] = []
  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text))) {
    if (match.index > last) parts.push(escapeHtml(text.slice(last, match.index)))
    const token = match[0]
    if (token.startsWith('**')) {
      parts.push(`<strong>${inlineHtml(token.slice(2, -2))}</strong>`)
    } else if (token.startsWith('`')) {
      parts.push(`<code>${escapeHtml(token.slice(1, -1))}</code>`)
    } else if (token.startsWith('[')) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (link) {
        parts.push(
          `<a href="${escapeHtml(link[2]!)}">${inlineHtml(link[1]!)}</a>`
        )
      }
    } else if (token.startsWith('<u>')) {
      parts.push(`<u>${inlineHtml(token.slice(3, -4))}</u>`)
    } else {
      parts.push(`<em>${inlineHtml(token.slice(1, -1))}</em>`)
    }
    last = match.index + token.length
  }
  if (last < text.length) parts.push(escapeHtml(text.slice(last)))
  return parts.join('')
}

function tableHtml(block: Block): string {
  const rows = block.rows ?? []
  if (rows.length === 0) return ''
  const [head, ...body] = rows
  return (
    '<table><thead><tr>' +
    head!.map((cell) => `<th>${inlineHtml(cell)}</th>`).join('') +
    '</tr></thead><tbody>' +
    body
      .map(
        (row) =>
          '<tr>' + row.map((cell) => `<td>${inlineHtml(cell)}</td>`).join('') + '</tr>'
      )
      .join('') +
    '</tbody></table>'
  )
}

/**
 * Converts the app's small markdown dialect into the HTML that the rich editor
 * and Word-compatible export share. Lists are grouped by marker type.
 */
export function markdownToHtml(source: string): string {
  const blocks = parseMarkdown(source)
  const output: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flush = (): void => {
    if (!list) return
    const tag = list.ordered ? 'ol' : 'ul'
    output.push(
      `<${tag}>${list.items.map((item) => `<li>${item}</li>`).join('')}</${tag}>`
    )
    list = null
  }
  for (const block of blocks) {
    if (block.type !== 'li') flush()
    if (block.type === 'h1') output.push(`<h1>${inlineHtml(block.text)}</h1>`)
    else if (block.type === 'h2') output.push(`<h2>${inlineHtml(block.text)}</h2>`)
    else if (block.type === 'h3') output.push(`<h3>${inlineHtml(block.text)}</h3>`)
    else if (block.type === 'p') output.push(`<p>${inlineHtml(block.text)}</p>`)
    else if (block.type === 'quote')
      output.push(`<blockquote><p>${inlineHtml(block.text)}</p></blockquote>`)
    else if (block.type === 'code')
      output.push(`<pre><code>${escapeHtml(block.text)}</code></pre>`)
    else if (block.type === 'table') output.push(tableHtml(block))
    else if (block.type === 'rule') output.push('<hr>')
    else if (block.type === 'li') {
      const ordered = (block.marker ?? '•') !== '•'
      if (!list || list.ordered !== ordered) {
        flush()
        list = { ordered, items: [] }
      }
      list.items.push(inlineHtml(block.text))
    }
  }
  flush()
  return output.join('')
}

const LEGACY_SIZE: Record<number, number> = {
  1: 10,
  2: 12,
  3: 14,
  4: 18,
  5: 24,
  6: 32,
  7: 48,
}

function styleValue(value: string | null): string {
  return value ? value.replace(/\s+/g, ' ').trim() : ''
}

/** Browser-side HTML to the app's markdown dialect for persistence/native. */
export function htmlToMarkdown(html: string): string {
  if (typeof document === 'undefined') {
    return html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|h[1-6]|li|tr|blockquote|pre)>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }
  const dom = new DOMParser().parseFromString(
    `<body>${html}</body>`,
    'text/html'
  )
  const lines: string[] = []

  const inline = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.nodeValue ?? ''
    if (!(node instanceof HTMLElement)) return ''
    const tag = node.tagName.toLowerCase()
    if (tag === 'br') return '\n'
    const inner = Array.from(node.childNodes).map(inline).join('')
    if (tag === 'strong' || tag === 'b') return `**${inner}**`
    if (tag === 'em' || tag === 'i') return `*${inner}*`
    if (tag === 'u') return `<u>${inner}</u>`
    if (tag === 'code') return `\`${inner}\``
    if (tag === 'a') return `[${inner}](${node.getAttribute('href') ?? ''})`
    if (tag === 'span') {
      const style = node.style
      let value = inner
      if (style.fontStyle === 'italic') value = `*${value}*`
      if (style.fontWeight && Number(style.fontWeight) >= 600) value = `**${value}**`
      if (style.textDecoration.includes('underline')) value = `<u>${value}</u>`
      return value
    }
    return inner
  }

  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = styleValue(node.nodeValue)
      if (text) lines.push(text)
      return
    }
    if (!(node instanceof HTMLElement)) return
    const tag = node.tagName.toLowerCase()
    if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
      lines.push(`${'#'.repeat(Number(tag[1]))} ${inline(node)}`)
      return
    }
    if (tag === 'p' || tag === 'div') {
      const text = styleValue(Array.from(node.childNodes).map(inline).join(''))
      if (text) lines.push(text)
      return
    }
    if (tag === 'ul' || tag === 'ol') {
      Array.from(node.children).forEach((item, index) => {
        if (item.tagName.toLowerCase() !== 'li') return
        const marker = tag === 'ol' ? `${index + 1}. ` : '- '
        lines.push(marker + styleValue(Array.from(item.childNodes).map(inline).join('')))
      })
      return
    }
    if (tag === 'blockquote') {
      const text = styleValue(Array.from(node.childNodes).map(inline).join(''))
      if (text) lines.push(text.split('\n').map((line) => `> ${line}`).join('\n'))
      return
    }
    if (tag === 'pre') {
      lines.push('```\n' + (node.textContent ?? '') + '\n```')
      return
    }
    if (tag === 'table') {
      const rows = Array.from(node.querySelectorAll('tr'))
      rows.forEach((row, index) => {
        const cells = Array.from(row.querySelectorAll('th,td')).map((cell) =>
          styleValue(cell.textContent)
        )
        lines.push('| ' + cells.join(' | ') + ' |')
        if (index === 0) lines.push('| ' + cells.map(() => '---').join(' | ') + ' |')
      })
      return
    }
    if (tag === 'hr') {
      lines.push('---')
      return
    }
    Array.from(node.childNodes).forEach(walk)
  }

  Array.from(dom.body.childNodes).forEach(walk)
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
}

export function htmlText(html: string): string {
  if (typeof document === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
  }
  const dom = new DOMParser().parseFromString(html, 'text/html')
  return (dom.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}

export function legacyFontSize(size: number): { level: number; pixels: number } {
  const sizes = Object.entries(LEGACY_SIZE).map(([level, pixels]) => ({
    level: Number(level),
    pixels,
  }))
  return sizes.reduce((best, entry) =>
    Math.abs(entry.pixels - size) < Math.abs(best.pixels - size) ? entry : best
  )
}

export function sizeFromLevel(level: string): number {
  return LEGACY_SIZE[Number(level)] ?? 16
}
