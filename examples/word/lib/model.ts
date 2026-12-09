import { accents, type Accent } from '../../shared/office'
import type { RichRun } from '@devansharora18/tardis-ts/scene'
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
  runs?: RichRun[]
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

const INLINE =
  /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|<u>[^<]+<\/u>|\[[^\]]+\]\([^)]+\))/g

function sameRunStyle(a: RichRun, b: RichRun): boolean {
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
    if (previous && sameRunStyle(previous, run)) previous.text += run.text
    else out.push({ ...run })
  }
  return out
}

/** Splits the markdown dialect into inline runs for the native editor. */
export function parseInlineRuns(text: string): RichRun[] {
  const out: RichRun[] = []
  let last = 0
  let match: RegExpExecArray | null
  INLINE.lastIndex = 0
  while ((match = INLINE.exec(text))) {
    if (match.index > last) out.push({ text: text.slice(last, match.index) })
    const token = match[0]
    if (token.startsWith('**')) {
      out.push({ text: token.slice(2, -2), bold: true })
    } else if (token.startsWith('`')) {
      out.push({ text: token.slice(1, -1), family: MONO, color: '#24292f' })
    } else if (token.startsWith('<u>')) {
      out.push({ text: token.slice(3, -4), underline: true })
    } else if (token.startsWith('[')) {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (link) out.push({ text: link[1]!, color: '#185abd', underline: true })
    } else {
      out.push({ text: token.slice(1, -1), italic: true })
    }
    last = match.index + token.length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return mergeRuns(out)
}

export function runsText(runs: readonly RichRun[]): string {
  return runs.map((run) => run.text).join('')
}

export function runsOf(block: NativeBlock): RichRun[] {
  if (block.runs && block.runs.length > 0) return block.runs
  return block.text ? [{ text: block.text }] : []
}

export function runsToMarkdown(runs: readonly RichRun[]): string {
  return runs
    .map((run) => {
      let text = run.text
      if (run.italic) text = `*${text}*`
      if (run.bold) text = `**${text}**`
      if (run.underline) text = `<u>${text}</u>`
      if (run.family === MONO) text = `\`${run.text}\``
      return text
    })
    .join('')
}

export function runsToHtml(runs: readonly RichRun[]): string {
  return runs
    .map((run) => {
      let html = escapeHtml(run.text).replace(/\n/g, '<br>')
      if (run.family === MONO) html = `<code>${html}</code>`
      if (run.underline) html = `<u>${html}</u>`
      if (run.italic) html = `<em>${html}</em>`
      if (run.bold) html = `<strong>${html}</strong>`
      const css = [
        run.family && run.family !== MONO ? `font-family:${run.family}` : '',
        run.size ? `font-size:${run.size}px` : '',
        run.color ? `color:${run.color}` : '',
        run.bold === false ? 'font-weight:400' : '',
        run.italic === false ? 'font-style:normal' : '',
        run.underline === false ? 'text-decoration:none' : '',
      ]
        .filter(Boolean)
        .join(';')
      if (css) html = `<span style="${css}">${html}</span>`
      return html
    })
    .join('')
}

export function blocksFromMarkdown(source: string): NativeBlock[] {
  return parseMarkdown(source).map((block) => {
    const runs =
      block.type === 'code'
        ? block.text
          ? [{ text: block.text }]
          : []
        : parseInlineRuns(block.text)
    return {
      type: block.type,
      text: runsText(runs),
      runs,
      marker: block.marker,
      rows: block.rows,
    }
  })
}

export function blocksToMarkdown(blocks: NativeBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === 'h1') return `# ${runsToMarkdown(runsOf(block))}`
      if (block.type === 'h2') return `## ${runsToMarkdown(runsOf(block))}`
      if (block.type === 'h3') return `### ${runsToMarkdown(runsOf(block))}`
      if (block.type === 'li') return `- ${runsToMarkdown(runsOf(block))}`
      if (block.type === 'quote') return `> ${runsToMarkdown(runsOf(block))}`
      if (block.type === 'code') return `\`\`\`\n${block.text}\n\`\`\``
      if (block.type === 'rule') return '---'
      if (block.type === 'table')
        return (block.rows ?? [])
          .map((row, index) => {
            const line = '| ' + row.join(' | ') + ' |'
            return index === 0 ? `${line}\n| ${row.map(() => '---').join(' | ')} |` : line
          })
          .join('\n')
      return runsToMarkdown(runsOf(block))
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
      const body = runsToHtml(runsOf(block))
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
            ? doc.blocks.map((block) => ({
                ...block,
                runs:
                  Array.isArray(block.runs) && block.runs.length > 0
                    ? block.runs
                    : block.text
                      ? [{ text: block.text }]
                      : [],
              }))
            : blocksFromMarkdown(doc.content),
      }))
  } catch {
    return seedDocs
  }
}
