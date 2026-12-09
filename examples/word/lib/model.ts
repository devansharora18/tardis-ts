import { accents, type Accent } from '../../shared/office'
import { escapeHtml, markdownToHtml } from './html'
import { parseMarkdown, type BlockType } from './markdown'

export interface BlockStyle {
  bold?: boolean
  italic?: boolean
  underline?: boolean
  family?: string
  size?: number
  color?: string
  align?: 'left' | 'center' | 'right'
}

export interface NativeBlock {
  type: BlockType
  text: string
  marker?: string
  rows?: string[][]
  style?: BlockStyle
}

export interface Doc {
  id: string
  title: string
  content: string
  html: string
  blocks: NativeBlock[]
}

export const ACCENT: Accent = accents.word
export const STORAGE_KEY = 'tardis-ts.word.documents.v3'
export const MONO = 'monospace'
export const SERIF = 'serif'
export const PAGE_WIDTH = 700

const seed: Array<Omit<Doc, 'html' | 'blocks'>> = [
  {
    id: 'review',
    title: 'Q4 Business Review.docx',
    content: `# Q4 Business Review

Prepared for the leadership team · November 2026

## Executive summary

Revenue closed at **$24,196** for the quarter, up 12% on the prior period.
Gross margin held at **38%**, two points below the plan, while units shipped
grew on the back of Widget Pro and the new services bundle.

The team is recommending a modest price increase in Q1 and a reallocation of
delivery capacity toward the two regions with the strongest demand.

## Performance

| Metric | Q4 | Q1 target |
| --- | --- | --- |
| Revenue | 24,196 | 28,551 |
| Gross margin | 38.0% | 40.0% |
| Units shipped | 506 | 560 |
| Active accounts | 86 | 96 |

## What changed

- Widget Pro now carries 41% of revenue, up from 33%.
- Services attach rate reached 62% in the West region.
- Delivery cost per order fell by 4% after the routing change.

## Risks

1. Unit price is flat while component costs rose 3%.
2. The East region is one account away from concentration risk.
3. Hiring two support roles would protect the Q1 ramp.

> The quarter is healthy, but the margin target depends on the price decision
> landing in January.

## Next steps

- Approve the Q1 price schedule by 6 December.
- Move two delivery pods to the West region.
- Reforecast margin after the first four weeks.

---

*Prepared by Dana Archer · Finance · Tardis Labs*`,
  },
  {
    id: 'release',
    title: 'Release notes.docx',
    content: `# Tardis TS 2.0

## Alpha 2

- Native and web targets from one TSX entry
- Spreadsheet, editor, paint, and docs examples
- Formula engine and markdown rendering
- Local persistence on both hosts

## Known limits

1. Pointer caret placement is not implemented.
2. Native file dialogs are not available.
3. Streaming SSR is not implemented.
`,
  },
  {
    id: 'meeting',
    title: 'Meeting notes.docx',
    content: `# Product review

## Agenda

- Q4 close
- Q1 plan
- Example suite quality

## Decisions

- Ship the office-quality example pass first.
- Keep benchmarks fixed after measurement.
- Publish the losses.

## Actions

- [ ] Review the ribbon spacing at 1280 px
- [ ] Add direct page editing
- [ ] Check native rendering on Linux
`,
  },
]

function plainInline(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<u>([^<]+)<\/u>/g, '$1')
}

export function blocksFromMarkdown(source: string): NativeBlock[] {
  return parseMarkdown(source).map((block) => ({
    type: block.type,
    text: plainInline(block.text),
    marker: block.marker,
    rows: block.rows,
  }))
}

export function blocksToMarkdown(blocks: NativeBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === 'h1') return `# ${block.text}`
      if (block.type === 'h2') return `## ${block.text}`
      if (block.type === 'h3') return `### ${block.text}`
      if (block.type === 'li') return `- ${block.text}`
      if (block.type === 'quote') return `> ${block.text}`
      if (block.type === 'code') return `\`\`\`\n${block.text}\n\`\`\``
      if (block.type === 'rule') return '---'
      if (block.type === 'table')
        return (block.rows ?? [])
          .map((row, index) => {
            const line = '| ' + row.join(' | ') + ' |'
            return index === 0 ? `${line}\n| ${row.map(() => '---').join(' | ')} |` : line
          })
          .join('\n')
      return block.text
    })
    .join('\n\n')
    .trim()
}

export function blocksToHtml(blocks: NativeBlock[]): string {
  return blocks
    .map((block) => {
      const style = block.style ?? {}
      const css = [
        style.family ? `font-family:${style.family}` : '',
        style.size ? `font-size:${style.size}px` : '',
        style.color ? `color:${style.color}` : '',
        style.align ? `text-align:${style.align}` : '',
      ]
        .filter(Boolean)
        .join(';')
      let body = escapeHtml(block.text).replace(/\n/g, '<br>')
      if (style.bold) body = `<strong>${body}</strong>`
      if (style.italic) body = `<em>${body}</em>`
      if (style.underline) body = `<u>${body}</u>`
      const attr = css ? ` style="${css}"` : ''
      if (block.type === 'h1') return `<h1${attr}>${body}</h1>`
      if (block.type === 'h2') return `<h2${attr}>${body}</h2>`
      if (block.type === 'h3') return `<h3${attr}>${body}</h3>`
      if (block.type === 'li') return `<ul><li${attr}>${body}</li></ul>`
      if (block.type === 'quote') return `<blockquote${attr}><p>${body}</p></blockquote>`
      if (block.type === 'code') return `<pre><code>${escapeHtml(block.text)}</code></pre>`
      if (block.type === 'rule') return '<hr>'
      if (block.type === 'table') {
        const rows = block.rows ?? []
        if (rows.length === 0) return ''
        const [head, ...rest] = rows
        return (
          '<table><thead><tr>' +
          head!.map((cell) => `<th>${escapeHtml(cell)}</th>`).join('') +
          '</tr></thead><tbody>' +
          rest
            .map(
              (row) =>
                '<tr>' + row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('') + '</tr>'
            )
            .join('') +
          '</tbody></table>'
        )
      }
      return `<p${attr}>${body}</p>`
    })
    .join('')
}

const seedDocs: Doc[] = seed.map((doc) => ({
  ...doc,
  html: markdownToHtml(doc.content),
  blocks: blocksFromMarkdown(doc.content),
}))

export function load(): Doc[] {
  if (typeof localStorage === 'undefined') return seedDocs
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return seedDocs
    const parsed = JSON.parse(stored) as Doc[]
    if (!Array.isArray(parsed) || parsed.length === 0) return seedDocs
    return parsed
      .filter(
        (doc) =>
          doc &&
          typeof doc.id === 'string' &&
          typeof doc.title === 'string' &&
          typeof doc.content === 'string'
      )
      .map((doc) => ({
        ...doc,
        html:
          typeof doc.html === 'string' && doc.html !== ''
            ? doc.html
            : markdownToHtml(doc.content),
        blocks:
          Array.isArray(doc.blocks) && doc.blocks.length > 0
            ? doc.blocks
            : blocksFromMarkdown(doc.content),
      }))
  } catch {
    return seedDocs
  }
}
