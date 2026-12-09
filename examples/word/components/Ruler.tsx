import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { PAGE_WIDTH } from '../lib/model'

export function Ruler(): SceneNode {
  const ticks = Array.from({ length: 26 }, (_, index) => index)
  return jsx(
    'div',
    {
      role: 'img',
      'aria-label': 'Ruler',
      style: {
        width: PAGE_WIDTH,
        height: 20,
        flexDirection: 'row',
        backgroundColor: office.chromeAlt,
        borderWidth: 1,
        borderColor: office.borderSoft,
      },
    },
    ...ticks.map((tick) =>
      jsx(
        'div',
        {
          key: tick,
          style: {
            width: PAGE_WIDTH / ticks.length,
            height: 20,
            justifyContent: 'flex-end',
            alignItems: 'center',
          },
        },
        tick % 4 === 0
          ? jsx(
              'span',
              { style: { fontSize: 8, color: office.dim, lineHeight: 10 } },
              String(tick)
            )
          : jsx('div', {
              style: { width: 1, height: 4, backgroundColor: office.border },
            })
      )
    )
  )
}
