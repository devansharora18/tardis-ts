import { accents, type Accent } from '../../shared/office'
import { markdownToHtml } from './html'

export interface Doc {
  id: string
  title: string
  content: string
  html: string
}

export const ACCENT: Accent = accents.word
export const STORAGE_KEY = 'tardis-ts.word.documents.v3'
export const MONO = 'monospace'
export const SERIF = 'serif'
export const PAGE_WIDTH = 700

const seed: Array<Omit<Doc, 'html'>> = [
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

const seedDocs: Doc[] = seed.map((doc) => ({
  ...doc,
  html: markdownToHtml(doc.content),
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
      }))
  } catch {
    return seedDocs
  }
}
