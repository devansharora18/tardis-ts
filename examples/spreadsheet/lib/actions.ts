import { getNode, pasteClipboard, writeClipboard, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { round } from './format'
import { cellRef, cellValue, columnName, displayCell, parseRef, shiftFormula } from './formula'
import {
  ACCENT,
  COLUMNS,
  ROWS,
  ROW_HEIGHT,
  STORAGE_KEY,
  type CellFormat,
  type CellPos,
  type Cells,
  type NumberFormat,
  type RowData,
  type Sheet,
  type Snapshot,
  loadWorkbook,
} from './model'
import {
  activeRef,
  activeSheet,
  anchorCell,
  clampCell,
  cells,
  draft,
  editing,
  focusCell,
  formats,
  formattedText,
  gridHeight,
  range,
  rangeLabel,
  scrollTop,
  setActiveSheet,
  setAnchorCell,
  setDraft,
  setEditing,
  setDragging,
  setFocusCell,
  setScrollTop,
  setTab,
  setSheets,
  setStatus,
  sheet,
  sheets,
  status,
  usedBounds,
} from './state'

const undoStack: Snapshot[] = []
const redoStack: Snapshot[] = []

let pendingDrag: CellPos | null = null
let dragFrame: number | null = null

export function flushDrag(): void {
  if (dragFrame !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(dragFrame)
  }
  dragFrame = null
  const target = pendingDrag
  pendingDrag = null
  if (target) selectCell(target.row, target.column, true)
}

export function queueDrag(target: CellPos): void {
  pendingDrag = target
  if (dragFrame !== null) return
  if (typeof requestAnimationFrame !== 'function') {
    flushDrag()
    return
  }
  dragFrame = requestAnimationFrame(() => {
    dragFrame = null
    const next = pendingDrag
    pendingDrag = null
    if (next) selectCell(next.row, next.column, true)
  })
}

export function endDrag(): void {
  setDragging(false)
  flushDrag()
}

export function cellAtNode(id: number | undefined): CellPos | null {
  if (id === undefined) return null
  let node: SceneNode | null | undefined = getNode(id)
  while (node) {
    if (node.a11y['role'] === 'gridcell') {
      const label = node.a11y['aria-label']
      const parsed = typeof label === 'string' ? parseRef(label) : null
      if (parsed && parsed.row < ROWS && parsed.column < COLUMNS.length) return parsed
    }
    node = node.parent
  }
  return null
}


export function updateActive(update: (entry: Sheet) => Sheet): void {
  setSheets((list) =>
    list.map((entry, index) => (index === activeSheet() ? update(entry) : entry))
  )
}

export function snapshot(): void {
  undoStack.push(JSON.parse(JSON.stringify({ sheets: sheets(), activeSheet: activeSheet() })) as Snapshot)
  if (undoStack.length > 40) undoStack.shift()
  redoStack.length = 0
}

export function restore(state: Snapshot): void {
  setSheets(state.sheets)
  const index = Math.min(state.activeSheet, state.sheets.length - 1)
  setActiveSheet(index)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft(state.sheets[index]?.cells.A1 ?? '')
  setScrollTop(0)
}

export function undo(): void {
  const previous = undoStack.pop()
  if (!previous) {
    setStatus('Nothing to undo')
    return
  }
  redoStack.push(
    JSON.parse(JSON.stringify({ sheets: sheets(), activeSheet: activeSheet() })) as Snapshot
  )
  restore(previous)
  setStatus('Undo')
}

export function redo(): void {
  const next = redoStack.pop()
  if (!next) {
    setStatus('Nothing to redo')
    return
  }
  undoStack.push(
    JSON.parse(JSON.stringify({ sheets: sheets(), activeSheet: activeSheet() })) as Snapshot
  )
  restore(next)
  setStatus('Redo')
}

export function beginEdit(initial?: string): void {
  if (initial !== undefined) setDraft(initial)
  setEditing(true)
  setStatus(`Editing ${activeRef()} — Enter applies, Escape cancels`)
}

export function revealRow(row: number): void {
  const top = row * ROW_HEIGHT
  const bottom = top + ROW_HEIGHT
  const height = gridHeight()
  if (top < scrollTop()) setScrollTop(top)
  else if (bottom > scrollTop() + height) setScrollTop(bottom - height)
}

export function selectCell(row: number, column: number, extend = false): void {
  const next = clampCell(row, column)
  const current = focusCell()
  const sameFocus = current.row === next.row && current.column === next.column
  setEditing(false)
  if (!extend) {
    const anchor = anchorCell()
    if (anchor.row !== next.row || anchor.column !== next.column) setAnchorCell(next)
  }
  if (!sameFocus) setFocusCell(next)
  const base = extend ? anchorCell() : next
  setDraft(cells()[cellRef(base.row, base.column)] ?? '')
  if (!sameFocus) revealRow(next.row)
}

export function selectColumn(column: number): void {
  const used = usedBounds()
  setAnchorCell({ row: 0, column })
  setFocusCell({ row: Math.max(0, used.bottom), column })
  setDraft(cells()[cellRef(0, column)] ?? '')
  setStatus(`Column ${columnName(column)} selected`)
}

export function selectRow(row: number): void {
  setAnchorCell({ row, column: 0 })
  setFocusCell({ row, column: COLUMNS.length - 1 })
  setDraft(cells()[cellRef(row, 0)] ?? '')
  setStatus(`Row ${row + 1} selected`)
}

export function selectAll(): void {
  const used = usedBounds()
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: Math.max(1, used.bottom), column: Math.max(1, used.right) })
  setDraft(cells().A1 ?? '')
  setStatus('Used range selected')
}

export function commit(move: 'down' | 'up' | 'right' | 'left' | null = null): void {
  const position = anchorCell()
  const ref = cellRef(position.row, position.column)
  const value = draft()
  const previous = cells()[ref] ?? ''
  if (value !== previous) {
    snapshot()
    updateActive((entry) => {
      const next = { ...entry.cells }
      if (value === '') delete next[ref]
      else next[ref] = value
      return { ...entry, cells: next }
    })
    setStatus(`${ref} saved`)
  }
  if (move === 'down') selectCell(position.row + 1, position.column)
  if (move === 'up') selectCell(position.row - 1, position.column)
  if (move === 'right') selectCell(position.row, position.column + 1)
  if (move === 'left') selectCell(position.row, position.column - 1)
}

export function clearRange(): void {
  const r = range()
  snapshot()
  updateActive((entry) => {
    const nextCells = { ...entry.cells }
    const nextFormats = { ...entry.formats }
    for (const ref of Object.keys(nextCells)) {
      const parsed = parseRef(ref)
      if (!parsed) continue
      if (
        parsed.row >= r.top &&
        parsed.row <= r.bottom &&
        parsed.column >= r.left &&
        parsed.column <= r.right
      ) {
        delete nextCells[ref]
      }
    }
    for (const ref of Object.keys(nextFormats)) {
      const parsed = parseRef(ref)
      if (!parsed) continue
      if (
        parsed.row >= r.top &&
        parsed.row <= r.bottom &&
        parsed.column >= r.left &&
        parsed.column <= r.right
      ) {
        delete nextFormats[ref]
      }
    }
    return { ...entry, cells: nextCells, formats: nextFormats }
  })
  setDraft('')
  setStatus(`Cleared ${rangeLabel()}`)
}

export function applyFormat(patch: Partial<CellFormat>): void {
  const r = range()
  const area = (r.bottom - r.top + 1) * (r.right - r.left + 1)
  if (area > 5000) {
    setStatus('Select fewer than 5,000 cells to format')
    return
  }
  snapshot()
  updateActive((entry) => {
    const next = { ...entry.formats }
    for (let row = r.top; row <= r.bottom; row += 1) {
      for (let column = r.left; column <= r.right; column += 1) {
        const ref = cellRef(row, column)
        next[ref] = { ...next[ref], ...patch }
      }
    }
    return { ...entry, formats: next }
  })
  setStatus(`Formatted ${rangeLabel()}`)
}

export function activeFormat(): CellFormat {
  return formats()[activeRef()] ?? {}
}

export function toggleBold(): void {
  applyFormat({ bold: !activeFormat().bold })
}

export function toggleItalic(): void {
  applyFormat({ italic: !activeFormat().italic })
}

export function toggleUnderline(): void {
  applyFormat({ underline: !activeFormat().underline })
}

export function align(value: 'left' | 'center' | 'right'): void {
  applyFormat({ align: value })
}

export function setNumber(number: NumberFormat, decimals?: number): void {
  applyFormat({
    number,
    decimals: decimals ?? (number === 'currency' ? 2 : number === 'percent' ? 1 : 0),
  })
}

export function changeDecimals(delta: number): void {
  const current = activeFormat()
  const fallback = current.number === 'currency' ? 2 : current.number === 'percent' ? 1 : 0
  const next = Math.min(6, Math.max(0, (current.decimals ?? fallback) + delta))
  applyFormat({ decimals: next })
}

export function applyHeaderStyle(): void {
  applyFormat({ bold: true, fill: ACCENT.main, color: '#ffffff', align: 'center' })
}

export function applyTotalStyle(): void {
  applyFormat({ bold: true, fill: ACCENT.tint })
}

export function copyRange(): boolean {
  const r = range()
  if ((r.bottom - r.top + 1) * (r.right - r.left + 1) > 5000) {
    setStatus('Selection is too large to copy')
    return false
  }
  const lines: string[] = []
  for (let row = r.top; row <= r.bottom; row += 1) {
    const values: string[] = []
    for (let column = r.left; column <= r.right; column += 1) {
      values.push(cells()[cellRef(row, column)] ?? '')
    }
    lines.push(values.join('\t'))
  }
  writeClipboard(lines.join('\n'))
  setStatus(`Copied ${rangeLabel()}`)
  return true
}

export function cutRange(): void {
  if (!copyRange()) return
  clearRange()
  setStatus(`Cut ${rangeLabel()}`)
}

export function pasteRange(): void {
  pasteClipboard((text) => {
    const lines = text.replace(/\r/g, '').split('\n')
    if (lines.length === 0 || (lines.length === 1 && lines[0] === '')) {
      setStatus('Clipboard is empty')
      return
    }
    snapshot()
    const start = anchorCell()
    updateActive((entry) => {
      const next = { ...entry.cells }
      lines.slice(0, 1000).forEach((line, rowOffset) => {
        line.split('\t').forEach((value, columnOffset) => {
          const row = start.row + rowOffset
          const column = start.column + columnOffset
          if (row >= ROWS || column >= COLUMNS.length) return
          const ref = cellRef(row, column)
          if (value === '') delete next[ref]
          else next[ref] = value
        })
      })
      return { ...entry, cells: next }
    })
    setStatus(`Pasted ${Math.min(lines.length, 1000)} row(s)`)
  })
}

export function stats(): { sum: number; count: number; numeric: number } | null {
  const r = range()
  if ((r.bottom - r.top + 1) * (r.right - r.left + 1) > 5000) return null
  let sum = 0
  let count = 0
  let numeric = 0
  for (let row = r.top; row <= r.bottom; row += 1) {
    for (let column = r.left; column <= r.right; column += 1) {
      const raw = cells()[cellRef(row, column)] ?? ''
      if (raw !== '') count += 1
      const value = cellValue(cellRef(row, column), cells())
      if (value !== null) {
        sum += value
        numeric += 1
      }
    }
  }
  return { sum, count, numeric }
}

export function statsText(): string {
  const value = stats()
  if (!value || value.numeric === 0) return ''
  const average = value.sum / value.numeric
  return `Average: ${round(average)}   Count: ${value.numeric}   Sum: ${round(value.sum)}`
}

export function aggregate(
  fn: 'SUM' | 'AVERAGE' | 'MIN' | 'MAX' | 'COUNT'
): void {
  const r = range()
  let target: CellPos
  let from: CellPos
  let to: CellPos
  if (r.top !== r.bottom || r.left !== r.right) {
    target = { row: r.bottom + 1, column: r.left }
    from = { row: r.top, column: r.left }
    to = { row: r.bottom, column: r.right }
  } else {
    let row = r.top - 1
    while (row >= 0 && cellValue(cellRef(row, r.left), cells()) !== null) row -= 1
    if (row === r.top - 1) {
      setStatus('Select a range of numbers first')
      return
    }
    target = { row: r.top, column: r.left }
    from = { row: row + 1, column: r.left }
    to = { row: r.top - 1, column: r.left }
  }
  if (target.row >= ROWS) {
    setStatus('No room below the selection')
    return
  }
  const formula = `=${fn}(${cellRef(from.row, from.column)}:${cellRef(to.row, to.column)})`
  snapshot()
  updateActive((entry) => ({
    ...entry,
    cells: { ...entry.cells, [cellRef(target.row, target.column)]: formula },
  }))
  setAnchorCell(target)
  setFocusCell(target)
  setDraft(formula)
  setStatus(`${fn} inserted at ${cellRef(target.row, target.column)}`)
}

export function rowKey(row: number, keyColumn: number, source: Cells): { text: string; number: number | null } {
  const text = displayCell(cellRef(row, keyColumn), source)
  // Number('') is 0, which would sort blank rows ahead of real data.
  const trimmed = text.trim()
  if (trimmed === '') return { text: '', number: null }
  const number = Number(trimmed)
  return { text, number: Number.isFinite(number) ? number : null }
}

export function sortRange(direction: 1 | -1): void {
  let r = range()
  if (r.top === r.bottom && r.left === r.right) {
    const used = usedBounds()
    r = { top: 0, left: 0, bottom: used.bottom, right: used.right }
  }
  if (r.bottom <= r.top) {
    setStatus('Not enough rows to sort')
    return
  }
  const keyColumn =
    anchorCell().column >= r.left && anchorCell().column <= r.right
      ? anchorCell().column
      : r.left
  const header = r.top === 0 ? 1 : 0
  if (r.bottom - r.top < header + 1) {
    setStatus('Not enough rows to sort')
    return
  }
  snapshot()
  const source = cells()
  const data: Array<{ key: { text: string; number: number | null }; data: RowData; from: number }> = []
  for (let row = r.top + header; row <= r.bottom; row += 1) {
    const rowCells: Array<string | undefined> = []
    const rowFormats: Array<CellFormat | undefined> = []
    for (let column = r.left; column <= r.right; column += 1) {
      const ref = cellRef(row, column)
      rowCells.push(source[ref])
      rowFormats.push(formats()[ref])
    }
    data.push({
      key: rowKey(row, keyColumn, source),
      data: { cells: rowCells, formats: rowFormats },
      from: row,
    })
  }
  const blank = (entry: (typeof data)[number]): boolean =>
    entry.key.number === null && entry.key.text.trim() === ''
  data.sort((a, b) => {
    // Blank rows stay at the bottom whichever direction is chosen.
    if (blank(a) !== blank(b)) return blank(a) ? 1 : -1
    if (a.key.number !== null && b.key.number !== null) {
      return (a.key.number - b.key.number) * direction
    }
    return a.key.text.localeCompare(b.key.text) * direction
  })
  updateActive((entry) => {
    const nextCells = { ...entry.cells }
    const nextFormats = { ...entry.formats }
    for (let row = r.top + header; row <= r.bottom; row += 1) {
      for (let column = r.left; column <= r.right; column += 1) {
        const ref = cellRef(row, column)
        delete nextCells[ref]
        delete nextFormats[ref]
      }
    }
    data.forEach((rowEntry, rowOffset) => {
      const row = r.top + header + rowOffset
      for (let column = r.left; column <= r.right; column += 1) {
        const ref = cellRef(row, column)
        const value = rowEntry.data.cells[column - r.left]
        const format = rowEntry.data.formats[column - r.left]
        if (value !== undefined) nextCells[ref] = shiftFormula(value, row - rowEntry.from)
        if (format) nextFormats[ref] = format
      }
    })
    return { ...entry, cells: nextCells, formats: nextFormats }
  })
  setStatus(`Sorted ${rangeLabel()} ${direction === 1 ? 'A to Z' : 'Z to A'}`)
}

export function removeDuplicates(): void {
  const base = usedBounds()
  const selected = range()
  const r =
    selected.top !== selected.bottom || selected.left !== selected.right
      ? selected
      : base
  const header = r.top === 0 ? 1 : 0
  const source = cells()
  const seen = new Set<string>()
  const keep: Array<{ row: number; data: RowData }> = []
  let removed = 0
  for (let row = r.top + header; row <= r.bottom; row += 1) {
    const data: RowData = { cells: [], formats: [] }
    for (let column = r.left; column <= r.right; column += 1) {
      const ref = cellRef(row, column)
      data.cells.push(source[ref])
      data.formats.push(formats()[ref])
    }
    const signature = data.cells.map((value) => value ?? '').join('\u0001')
    if (seen.has(signature)) {
      removed += 1
    } else {
      seen.add(signature)
      keep.push({ row, data })
    }
  }
  if (removed === 0) {
    setStatus('No duplicate rows found')
    return
  }
  snapshot()
  updateActive((entry) => {
    const nextCells = { ...entry.cells }
    const nextFormats = { ...entry.formats }
    for (let row = r.top + header; row <= r.bottom; row += 1) {
      for (let column = r.left; column <= r.right; column += 1) {
        const ref = cellRef(row, column)
        delete nextCells[ref]
        delete nextFormats[ref]
      }
    }
    keep.forEach((entryRow, offset) => {
      const row = r.top + header + offset
      for (let column = r.left; column <= r.right; column += 1) {
        const ref = cellRef(row, column)
        const value = entryRow.data.cells[column - r.left]
        const format = entryRow.data.formats[column - r.left]
        if (value !== undefined) nextCells[ref] = value
        if (format) nextFormats[ref] = format
      }
    })
    return { ...entry, cells: nextCells, formats: nextFormats }
  })
  setStatus(`Removed ${removed} duplicate row(s)`)
}

export function addSheet(): void {
  snapshot()
  const name = `Sheet${sheets().length + 1}`
  const next = [...sheets(), { name, cells: {}, formats: {} }]
  setSheets(next)
  setActiveSheet(next.length - 1)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft('')
  setScrollTop(0)
  setStatus(`Added ${name}`)
}

export function deleteSheet(): void {
  if (sheets().length === 1) {
    setStatus('A workbook needs at least one sheet')
    return
  }
  snapshot()
  const index = activeSheet()
  const next = sheets().filter((_, position) => position !== index)
  setSheets(next)
  const target = Math.max(0, index - 1)
  setActiveSheet(target)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft(next[target]?.cells.A1 ?? '')
  setStatus('Sheet deleted')
}

export function switchSheet(index: number): void {
  if (index < 0 || index >= sheets().length) return
  setActiveSheet(index)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft(sheets()[index]?.cells.A1 ?? '')
  setScrollTop(0)
  setStatus(`Switched to ${sheets()[index]?.name ?? 'sheet'}`)
}

export function saveWorkbook(): void {
  try {
    if (typeof localStorage === 'undefined') throw new Error('no storage')
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 2, sheets: sheets(), activeSheet: activeSheet() })
    )
    setStatus('Workbook saved to this device')
  } catch {
    setStatus('Save is unavailable in this host')
  }
}

export function openWorkbook(): void {
  const saved = loadWorkbook()
  if (!saved) {
    setStatus('No saved workbook found')
    return
  }
  snapshot()
  setSheets(saved)
  setActiveSheet(0)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft(saved[0]?.cells.A1 ?? '')
  setScrollTop(0)
  setStatus('Workbook opened')
}

export function newWorkbook(): void {
  snapshot()
  setSheets([{ name: 'Sheet1', cells: {}, formats: {} }])
  setActiveSheet(0)
  setAnchorCell({ row: 0, column: 0 })
  setFocusCell({ row: 0, column: 0 })
  setDraft('')
  setScrollTop(0)
  setTab('home')
  setStatus('New workbook — Undo restores the previous one')
}

export function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`
}

export function workbookCsv(): string {
  const used = usedBounds()
  const lines: string[] = []
  for (let row = 0; row <= used.bottom; row += 1) {
    const values: string[] = []
    for (let column = 0; column <= used.right; column += 1) {
      values.push(csvEscape(formattedText(cellRef(row, column))))
    }
    lines.push(values.join(','))
  }
  return lines.join('\n')
}

export function exportCsv(): void {
  const csv = workbookCsv()
  writeClipboard(csv)
  if (typeof document !== 'undefined') {
    const anchor = document.createElement('a')
    anchor.href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`
    anchor.download = `${sheet().name.replace(/\s+/g, '-').toLowerCase()}.csv`
    anchor.click()
  }
  setStatus('Exported CSV')
}

export function printWorkbook(): void {
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print()
    setStatus('Print dialog opened')
  } else {
    setStatus('Printing is available on the web build')
  }
}

export function copySummary(): void {
  const value = stats()
  const summary = [
    `Tardis Sheet — ${sheet().name}`,
    `${ROWS.toLocaleString()} rows × ${COLUMNS.length} columns`,
    `Selection: ${rangeLabel()}`,
    value ? `Sum: ${round(value.sum)}  Average: ${round(value.sum / Math.max(1, value.numeric))}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  writeClipboard(summary)
  setStatus('Summary copied')
}
