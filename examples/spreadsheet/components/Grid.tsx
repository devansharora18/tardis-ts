import { VirtualList, type SceneEvent, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT, COLUMNS, ROW_HEADER, ROW_HEIGHT, ROWS } from '../lib/model'
import {
  anchorCell,
  endDrag,
  focusCell,
  gridHeight,
  onGridKey,
  registerGrid,
  rows,
  scrollTop,
  selectCell,
  selectRow,
  setScrollTop,
  showHeadings,
} from '../lib/store'
import { Cell } from './Cell'
import { GridHeader } from './GridHeader'
import { SelectionBars } from './SelectionBars'

export function Grid(): SceneNode {
  const scroll = (
    <div
      style={{
        flexGrow: 1,
        minHeight: 0,
        position: 'relative',
        // A narrow window shrinks all ten columns instead of pushing the
        // sheet sideways; below the floor the web host scrolls them.
        overflow: 'auto',
        backgroundColor: office.surface,
      }}
      onPointerUp={endDrag}
      onKeyDown={onGridKey}
      onTab={(event: SceneEvent) => {
        event.defaultPrevented = true
        const position = focusCell()
        selectCell(position.row, position.column + (event.mods?.shift ? -1 : 1))
      }}
      tabIndex={0}
    >
      <VirtualList
        items={rows}
        rowHeight={ROW_HEIGHT}
        height={gridHeight()}
        overscan={3}
        scrollTop={() => scrollTop()}
        onScroll={setScrollTop}
        renderRow={(row: number) => (
          <div
            key={row}
            style={{
              height: ROW_HEIGHT,
              flexDirection: 'row',
              backgroundColor: office.surface,
            }}
          >
            {showHeadings() ? (
              <div
                role="button"
                tabIndex={0}
                aria-label={`Select row ${row + 1}`}
                onClick={() => selectRow(row)}
                style={() => ({
                  width: ROW_HEADER,
                  height: ROW_HEIGHT,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderColor: office.borderSoft,
                  borderWidth: 1,
                  backgroundColor: anchorCell().row === row ? ACCENT.tint : office.chrome,
                })}
              >
                <span
                  style={() => ({
                    fontSize: 10,
                    color: anchorCell().row === row ? ACCENT.dark : office.dim,
                  })}
                >
                  {String(row + 1)}
                </span>
              </div>
            ) : null}
            {COLUMNS.map((_, column) => (
              <Cell key={column} row={row} column={column} />
            ))}
          </div>
        )}
      />
      <SelectionBars />
    </div>
  )
  const node = (
    <div
      id="sheet-grid"
      style={{
        flexGrow: 1,
        flexDirection: 'column',
        minHeight: 0,
        backgroundColor: office.surface,
        borderColor: office.border,
        borderWidth: 1,
        marginLeft: 6,
        marginRight: 6,
        marginBottom: 2,
      }}
    >
      {showHeadings() ? <GridHeader /> : null}
      {scroll}
    </div>
  )
  registerGrid(scroll.id)
  return node
}
