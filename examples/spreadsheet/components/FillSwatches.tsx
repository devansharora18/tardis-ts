import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { FILL_COLORS } from '../lib/model'
import { applyFormat } from '../lib/store'

export function FillSwatches(): SceneNode {
  return jsx(
    'div',
    { style: { flexDirection: 'row', gap: 2, alignItems: 'center' } },
    ...FILL_COLORS.map((color) =>
      jsx('div', {
        key: color,
        role: 'button',
        tabIndex: 0,
        'aria-label': `Fill ${color}`,
        onClick: () => applyFormat({ fill: color }),
        style: {
          width: 22,
          height: 22,
          backgroundColor: color,
          borderWidth: 1,
          borderColor: color === '#ffffff' ? office.border : color,
          borderRadius: 2,
        },
      })
    ),
    jsx(
      'div',
      {
        role: 'button',
        tabIndex: 0,
        'aria-label': 'No fill',
        onClick: () => applyFormat({ fill: undefined }),
        style: {
          width: 24,
          height: 22,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: office.surface,
          borderWidth: 1,
          borderColor: office.border,
          borderRadius: 2,
        },
      },
      jsx('span', { style: { fontSize: 10, color: office.danger, lineHeight: 10 } }, '×')
    )
  )
}
