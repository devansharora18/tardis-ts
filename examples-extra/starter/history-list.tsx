// The six most recent values, newest first.
import { dynamic, jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../examples/shared/office'
import { history } from './state'

export function HistoryList(): SceneNode {
  return jsx(
    'div',
    { style: { width: 220, padding: 14, gap: 6, backgroundColor: office.chrome } },
    jsx('span', { style: { fontSize: 10, fontWeight: 600, color: office.muted } }, 'HISTORY'),
    dynamic(() =>
      history().length === 0
        ? jsx('span', { style: { fontSize: 10.5, color: office.dim } }, 'No values yet')
        : jsx(
            'div',
            { style: { gap: 4 } },
            ...history().map((value, index) =>
              jsx(
                'span',
                { key: index, style: { fontSize: 11, color: office.ink } },
                String(value)
              )
            )
          )
    )
  )
}
