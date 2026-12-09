import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT, ROW_HEADER, ROW_HEIGHT } from '../lib/model'
import { cellWidth, gridHeight, range, scrollTop, showHeadings } from '../lib/store'

export function SelectionBars(): SceneNode {
  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
      }}
    >
      {(() => {
        const r = range()
        const top = r.top * ROW_HEIGHT - scrollTop()
        const left = (showHeadings() ? ROW_HEADER : 0) + r.left * cellWidth()
        const width = (r.right - r.left + 1) * cellWidth()
        const height = (r.bottom - r.top + 1) * ROW_HEIGHT
        if (top + height < 0 || top > gridHeight()) return []
        const bar = (key: string, style: Record<string, unknown>): SceneNode => (
          <div
            key={key}
            style={{
              position: 'absolute',
              backgroundColor: ACCENT.main,
              ...style,
            }}
          />
        )
        return [
          bar('top', { left, top, width, height: 2 }),
          bar('bottom', { left, top: top + height - 2, width, height: 2 }),
          bar('left', { left, top, width: 2, height }),
          bar('right', { left: left + width - 2, top, width: 2, height }),
          <div
            key="handle"
            style={{
              position: 'absolute',
              left: left + width - 4,
              top: top + height - 4,
              width: 7,
              height: 7,
              backgroundColor: ACCENT.main,
              borderWidth: 1,
              borderColor: office.surface,
            }}
          />,
        ]
      })()}
    </div>
  )
}
