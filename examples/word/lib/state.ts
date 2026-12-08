import { createSignal, useViewport, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { ribbonHeight } from '../../shared/office'
import { load, type Doc } from './model'

export const sourceRef: { node: SceneNode | null } = { node: null }

export const [docs, setDocs] = createSignal<Doc[]>(load())
export const [activeId, setActiveId] = createSignal(docs()[0]!.id)
export const [status, setStatus] = createSignal('Saved locally')
export const [query, setQuery] = createSignal('')
export const [sourceOpen, setSourceOpen] = createSignal(false)
export const viewport = useViewport()
// The navigation pane is a column beside a 620 px page; below ~1000 px it
// becomes a full-width panel, so it starts collapsed there like Word's.
export const [navOpen, setNavOpen] = createSignal(viewport.width() >= 1000)
export const [rulerOn, setRulerOn] = createSignal(true)
export const [margin, setMargin] = createSignal(64)
export const [spacing, setSpacing] = createSignal(1.15)
export const [bodySize, setBodySize] = createSignal(16)
// Measured page height on hosts with a DOM; the estimate covers native.
export const [measuredPage, setMeasuredPage] = createSignal(0)
export const [caret, setCaret] = createSignal(0)
export const [tab, setTab] = createSignal('home')

export function active(): Doc {
  return docs().find((doc) => doc.id === activeId()) ?? docs()[0]!
}

export function titleOf(doc: Doc): string {
  return doc.title
}

export function navCompact(): boolean {
  return viewport.width() < 1000
}

export function sourceSplit(): boolean {
  return viewport.width() >= 1200
}

export function sourceWidth(): number {
  return sourceSplit() ? 344 : viewport.width() - (navOpen() && !navCompact() ? 214 : 0)
}

export function currentRibbonHeight(): number {
  return ribbonHeight(viewport.width(), tab() === 'home')
}

export function sourceViewHeight(): number {
  return Math.max(
    180,
    viewport.height() - (86 + currentRibbonHeight() + 31 + 28 + 22 + 18)
  )
}

export function sourceFieldHeight(): number {
  const width = Math.max(220, sourceWidth() - 34)
  const chars = Math.max(12, Math.floor(width / 7.2))
  const lines = active().content.split('\n')
  const wrapped = lines.reduce(
    (sum, line) => sum + Math.max(1, Math.ceil(line.length / chars)),
    0
  )
  return Math.max(220, Math.round(wrapped * 19 * 1.2 + 20))
}
