import {
  focusNode,
  TextField,
  type SceneEvent,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { read } from '../../shared/read'
import { office } from '../../shared/office'
import { isNumericText, underline } from '../lib/format'
import { cellRef, displayCell } from '../lib/formula'
import { ACCENT, COLUMNS, ROW_HEIGHT, type CellFormat } from '../lib/model'
import {
  activeRef,
  anchorCell,
  beginEdit,
  cellAtNode,
  cellWidth,
  cells,
  commit,
  draft,
  dragging,
  editing,
  endDrag,
  focusGrid,
  formats,
  formattedText,
  queueDrag,
  range,
  selectCell,
  setDragging,
  setDraft,
  setEditing,
  setStatus,
  showGridlines,
} from '../lib/store'
export function Cell(props: { row: number; column: number }): SceneNode {
  const row = read(props.row)
  const column = read(props.column)
  const ref = cellRef(row, column)
  const active = (): boolean => anchorCell().row === row && anchorCell().column === column
  const inRange = (): boolean => {
    const r = range()
    return row >= r.top && row <= r.bottom && column >= r.left && column <= r.right
  }
  const format = (): CellFormat => formats()[ref] ?? {}
  const numeric = (): boolean => isNumericText(displayCell(ref, cells()))
  const align = (): 'left' | 'center' | 'right' => format().align ?? (numeric() ? 'right' : 'left')
  // Like a spreadsheet, a text cell may run over the empty cells to its right
  // instead of cutting the words off; the next filled cell still stops it.
  const spills = (): boolean => {
    const raw = cells()[ref] ?? ''
    if (raw === '' || raw.startsWith('=') || numeric()) return false
    if (raw.length < 14) return false
    const source = cells()
    const needed = Math.ceil((raw.length * 6.6) / cellWidth())
    for (let next = column + 1; next <= column + needed; next += 1) {
      if (next >= COLUMNS.length) return true
      if ((source[cellRef(row, next)] ?? '') !== '') return false
    }
    return true
  }
  return (
    <div
      role="gridcell"
      aria-label={ref}
      aria-selected={() => (inRange() ? 'true' : 'false')}
      onPointerDown={(event: SceneEvent) => {
        if (editing()) {
          setEditing(false)
          commit()
        }
        setDragging(true)
        selectCell(row, column, event.mods?.shift ?? false)
      }}
      onDoubleClick={() => {
        endDrag()
        selectCell(row, column, false)
        beginEdit()
      }}
      onPointerMove={(event: SceneEvent) => {
        if (!dragging()) return
        const target = cellAtNode(event.node)
        if (target) queueDrag(target)
      }}
      onPointerUp={endDrag}
      style={() => {
        const f = format()
        const selected = inRange()
        return {
          width: cellWidth(),
          height: ROW_HEIGHT,
          paddingLeft: 6,
          paddingRight: 6,
          // The cell is a column, so horizontal alignment is `alignItems` and
          // the content is vertically centred.
          alignItems:
            align() === 'right' ? 'flex-end' : align() === 'center' ? 'center' : 'flex-start',
          justifyContent: 'center',
          overflow: spills() ? 'visible' : 'hidden',
          position: spills() ? 'relative' : undefined,
          zIndex: spills() ? 1 : undefined,
          borderWidth: active() ? 2 : 1,
          borderColor: active()
            ? ACCENT.main
            : showGridlines()
              ? office.borderSoft
              : office.surface,
          backgroundColor: selected ? (f.fill ?? ACCENT.soft) : (f.fill ?? office.surface),
          userSelect: 'none',
        }
      }}
    >
      {(() => {
        if (!(editing() && active())) {
          return (
            <span
              style={() => {
                const f = format()
                return {
                  color: f.color ?? office.ink,
                  fontSize: 12,
                  lineHeight: 16,
                  fontWeight: f.bold ? 600 : 400,
                  fontStyle: f.italic ? 'italic' : 'normal',
                  whiteSpace: 'nowrap',
                  userSelect: 'none',
                }
              }}
            >
              {(() => {
                const value = formattedText(ref)
                return format().underline ? underline(value) : value
              })()}
            </span>
          )
        }
        const field = (
          <TextField
            value={() => draft()}
            onChange={setDraft}
            onSubmit={() => {
              setEditing(false)
              commit('down')
              focusGrid()
            }}
            onTab={(event: SceneEvent) => {
              event.defaultPrevented = true
              setEditing(false)
              commit(event.mods?.shift ? 'left' : 'right')
              focusGrid()
            }}
            onKeyDown={(event: SceneEvent) => {
              if (event.key === 'Escape') {
                event.preventDefault?.()
                setDraft(cells()[activeRef()] ?? '')
                setEditing(false)
                setStatus('Ready')
                focusGrid()
              }
            }}
            caretOnFocus="end"
            ariaLabel={ref}
            width={cellWidth() - 16}
            height={ROW_HEIGHT - 8}
            padding={0}
            lineHeight={16}
            fontSize={12}
            backgroundColor={office.surface}
            color={office.ink}
            placeholderColor={office.dim}
            selectionColor={ACCENT.soft}
            caretColor={ACCENT.main}
            borderWidth={0}
            borderRadius={0}
          />
        )
        queueMicrotask(() => focusNode(field.id))
        return field
      })()}
    </div>
  )
}
