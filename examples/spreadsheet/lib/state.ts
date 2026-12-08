import {
  createSignal,
  focusNode,
  getNode,
  useViewport,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { ribbonHeight } from '../../shared/office'
import { formattedText as formatText } from './format'
import { cellRef, columnName, parseRef } from './formula'
import {
  ACCENT,
  COLUMNS,
  ROWS,
  ROW_HEADER,
  ROW_HEIGHT,
  loadWorkbook,
  seedCells,
  seedSheets,
  type CellPos,
  type Cells,
  type Formats,
  type Range,
  type Sheet,
} from './model'

export const [sheets, setSheets] = createSignal<Sheet[]>(loadWorkbook() ?? seedSheets())
export const [activeSheet, setActiveSheet] = createSignal(0)
export const [anchorCell, setAnchorCell] = createSignal<CellPos>({ row: 0, column: 0 })
export const [focusCell, setFocusCell] = createSignal<CellPos>({ row: 0, column: 0 })
export const [draft, setDraft] = createSignal(seedCells().A1 ?? '')
export const [editing, setEditing] = createSignal(false)
export const [status, setStatus] = createSignal('Ready')
export const [scrollTop, setScrollTop] = createSignal(0)
export const [tab, setTab] = createSignal('home')
export const [showFormulas, setShowFormulas] = createSignal(false)
export const [showGridlines, setShowGridlines] = createSignal(true)
export const [showHeadings, setShowHeadings] = createSignal(true)
export const [showFormulaBar, setShowFormulaBar] = createSignal(true)
export const [dragging, setDragging] = createSignal(false)
export const viewport = useViewport()

export const rows = Array.from({ length: ROWS }, (_, index) => index)
let gridNodeId: number | null = null

export function registerGrid(id: number): void {
  gridNodeId = id
}

export function focusGrid(): void {
  if (gridNodeId !== null) focusNode(gridNodeId)
}

export function sheet(): Sheet {
  return sheets()[activeSheet()] ?? sheets()[0]!
}

export function cells(): Cells {
  return sheet().cells
}

export function formats(): Formats {
  return sheet().formats
}

export function formattedText(ref: string): string {
  return formatText(ref, cells(), formats(), showFormulas())
}

// Chrome above the grid: title 32 + tabs 31, formula bar 35, column
// headings 26, grid borders 2, sheet tabs 28, and status bar 23.
export function gridHeight(): number {
  const chrome =
    116 +
    ribbonHeight(viewport.width(), true) +
    (showFormulaBar() ? 35 : 0) +
    (showHeadings() ? 26 : 0)
  return Math.max(140, viewport.height() - chrome)
}

export function formulaWidth(): number {
  return Math.max(280, viewport.width() - 250)
}

// Ten columns share the full grid width; the row header only exists when
// headings are on. A 56 px floor keeps labels readable on tiny windows.
export function cellWidth(): number {
  const available = viewport.width() - 14 - (showHeadings() ? ROW_HEADER : 0)
  return Math.max(56, available / COLUMNS.length)
}

export function activeRef(): string {
  return cellRef(anchorCell().row, anchorCell().column)
}

export function clampCell(row: number, column: number): CellPos {
  return {
    row: Math.min(Math.max(0, row), ROWS - 1),
    column: Math.min(Math.max(0, column), COLUMNS.length - 1),
  }
}

export function range(): Range {
  const a = anchorCell()
  const f = focusCell()
  return {
    top: Math.min(a.row, f.row),
    left: Math.min(a.column, f.column),
    bottom: Math.max(a.row, f.row),
    right: Math.max(a.column, f.column),
  }
}

export function rangeLabel(): string {
  const r = range()
  const start = cellRef(r.top, r.left)
  const end = cellRef(r.bottom, r.right)
  return start === end ? start : `${start}:${end}`
}

export function usedBounds(): Range {
  let bottom = 0
  let right = 0
  for (const ref of Object.keys(cells())) {
    const parsed = parseRef(ref)
    if (!parsed) continue
    bottom = Math.max(bottom, parsed.row)
    right = Math.max(right, parsed.column)
  }
  for (const ref of Object.keys(formats())) {
    const parsed = parseRef(ref)
    if (!parsed) continue
    bottom = Math.max(bottom, parsed.row)
    right = Math.max(right, parsed.column)
  }
  return { top: 0, left: 0, bottom, right }
}
