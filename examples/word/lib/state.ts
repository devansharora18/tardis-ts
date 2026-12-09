import { createSignal, useViewport } from '@devansharora18/tardis-ts/scene'
import type { RichRun } from '@devansharora18/tardis-ts/scene'
import { ribbonHeight } from '../../shared/office'
import { load, type Doc } from './model'

export interface RichFormat {
  bold: boolean
  italic: boolean
  underline: boolean
  align: 'left' | 'center' | 'right'
  family: string
  size: number
  color: string
}

export const FONT_FAMILIES = [
  { label: 'Sans', value: 'Arial' },
  { label: 'Serif', value: 'Georgia' },
  { label: 'Mono', value: 'Courier New' },
]

export const FONT_SIZES = [10, 12, 14, 18, 24, 32, 48]
export const TEXT_COLORS = [
  '#201f1e',
  '#185abd',
  '#c00000',
  '#107c41',
  '#c55a11',
  '#7030a0',
  '#605e5c',
  '#ffffff',
]

export const [docs, setDocs] = createSignal<Doc[]>(load())
export const [activeId, setActiveId] = createSignal(docs()[0]!.id)
export const [status, setStatus] = createSignal('Saved locally')
export const [query, setQuery] = createSignal('')
export const viewport = useViewport()
// The navigation pane is a column beside the page; below ~1000 px it becomes
// a full-width panel, so it starts collapsed there like Word's.
export const [navOpen, setNavOpen] = createSignal(viewport.width() >= 1000)
export const [rulerOn, setRulerOn] = createSignal(true)
export const [margin, setMargin] = createSignal(64)
export const [spacing, setSpacing] = createSignal(1.15)
export const [bodySize, setBodySize] = createSignal(16)
// Measured page height on hosts with a DOM; the estimate covers native.
export const [measuredPage, setMeasuredPage] = createSignal(0)
export const [tab, setTab] = createSignal('home')
export const [richReady, setRichReady] = createSignal(false)
export const [activeBlock, setActiveBlock] = createSignal<number | null>(null)
export const [blockVersion, setBlockVersion] = createSignal(0)

export interface NativeCursor {
  block: number
  anchor: number
  caret: number
  focused: boolean
}

export const [nativeCursor, setNativeCursor] = createSignal<NativeCursor>({
  block: 0,
  anchor: 0,
  caret: 0,
  focused: false,
})

/** Format chosen with a collapsed caret; applies to the next typed text. */
export const [typingStyle, setTypingStyle] = createSignal<Partial<RichRun> | null>(null)
export const [formatState, setFormatState] = createSignal<RichFormat>({
  bold: false,
  italic: false,
  underline: false,
  align: 'left',
  family: 'Georgia',
  size: 16,
  color: '#201f1e',
})

export function active(): Doc {
  return docs().find((doc) => doc.id === activeId()) ?? docs()[0]!
}

export function titleOf(doc: Doc): string {
  return doc.title
}

export function navCompact(): boolean {
  return viewport.width() < 1000
}

export function currentRibbonHeight(): number {
  return ribbonHeight(viewport.width(), tab() === 'home')
}
