import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT } from '../lib/model'
import { formatState, TEXT_COLORS } from '../lib/store'
import { richColor } from '../lib/rich'

export function ColorSwatches(): SceneNode {
  return (
    <div style={{ flexDirection: 'row', gap: 2, alignItems: 'center' }}>
      {TEXT_COLORS.map((color) => (
        <div
          key={color}
          role="button"
          tabIndex={0}
          aria-label={`Text color ${color}`}
          onClick={() => richColor(color)}
          style={() => ({
            width: 22,
            height: 22,
            backgroundColor: color,
            borderWidth: formatState().color === color ? 2 : 1,
            borderColor:
              formatState().color === color
                ? ACCENT.main
                : color === '#ffffff'
                  ? office.border
                  : color,
            borderRadius: 2,
          })}
        />
      ))}
    </div>
  )
}
