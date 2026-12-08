import type { SceneEvent } from '@devansharora18/tardis-ts/scene'
import { COLUMNS } from './model'
import {
  beginEdit,
  clearRange,
  commit,
  copyRange,
  cutRange,
  pasteRange,
  redo,
  selectAll,
  selectCell,
  undo,
} from './actions'
import {
  activeRef,
  cells,
  focusCell,
  focusGrid,
  setDraft,
  setStatus,
} from './state'

export function handleCommand(event: SceneEvent, key: string): boolean {
  switch (key.toLowerCase()) {
    case 'z':
      event.preventDefault?.()
      undo()
      return true
    case 'y':
      event.preventDefault?.()
      redo()
      return true
    case 'c':
      event.preventDefault?.()
      copyRange()
      return true
    case 'x':
      event.preventDefault?.()
      cutRange()
      return true
    case 'v':
      event.preventDefault?.()
      pasteRange()
      return true
    case 'a':
      event.preventDefault?.()
      selectAll()
      return true
    default:
      return false
  }
}

export function onAppKey(event: SceneEvent): void {
  const mods = event.mods ?? { ctrl: false, shift: false, alt: false, meta: false }
  const key = event.key ?? ''
  if (mods.ctrl || mods.meta) {
    if (handleCommand(event, key)) focusGrid()
    return
  }
  // Enter, space, and Tab belong to the focused button or tab.
  if (key === 'Enter' || key === ' ' || key === 'Tab') return
  onGridKey(event)
  focusGrid()
}

export function onGridKey(event: SceneEvent): void {
  const position = focusCell()
  const mods = event.mods ?? { ctrl: false, shift: false, alt: false, meta: false }
  const command = mods.ctrl || mods.meta
  const key = event.key ?? ''
  if (command && handleCommand(event, key)) return
  if (mods.shift && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) {
    event.preventDefault?.()
    if (key === 'ArrowUp') selectCell(position.row - 1, position.column, true)
    if (key === 'ArrowDown') selectCell(position.row + 1, position.column, true)
    if (key === 'ArrowLeft') selectCell(position.row, position.column - 1, true)
    if (key === 'ArrowRight') selectCell(position.row, position.column + 1, true)
    return
  }
  switch (key) {
    case 'ArrowUp':
      event.preventDefault?.()
      selectCell(position.row - 1, position.column)
      return
    case 'ArrowDown':
      event.preventDefault?.()
      selectCell(position.row + 1, position.column)
      return
    case 'ArrowLeft':
      event.preventDefault?.()
      selectCell(position.row, position.column - 1)
      return
    case 'ArrowRight':
      event.preventDefault?.()
      selectCell(position.row, position.column + 1)
      return
    case 'PageUp':
      event.preventDefault?.()
      selectCell(position.row - 20, position.column)
      return
    case 'PageDown':
      event.preventDefault?.()
      selectCell(position.row + 20, position.column)
      return
    case 'Home':
      event.preventDefault?.()
      selectCell(position.row, 0)
      return
    case 'End':
      event.preventDefault?.()
      selectCell(position.row, COLUMNS.length - 1)
      return
    case 'Enter':
      event.preventDefault?.()
      commit(mods.shift ? 'up' : 'down')
      return
    case 'Escape':
      setDraft(cells()[activeRef()] ?? '')
      setStatus('Ready')
      return
    case 'Delete':
    case 'Backspace':
      event.preventDefault?.()
      clearRange()
      return
    case 'F2':
      event.preventDefault?.()
      beginEdit()
      return
    default:
      break
  }
  if (key.length === 1 && !mods.alt && !command) beginEdit(key)
}
