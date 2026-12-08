import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { ACCENT, COLUMNS, HEADER_HEIGHT, ROW_HEADER } from '../lib/model'
import { anchorCell, cellWidth, selectAll, selectColumn } from '../lib/store'

export function GridHeader(): SceneNode {
  return jsx(
    'div',
    {
      style: {
        height: HEADER_HEIGHT,
        minHeight: HEADER_HEIGHT,
        flexDirection: 'row',
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        role: 'button',
        tabIndex: 0,
        'aria-label': 'Select used range',
        onClick: selectAll,
        style: {
          width: ROW_HEADER,
          height: HEADER_HEIGHT,
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingRight: 5,
          borderColor: office.borderSoft,
          borderWidth: 1,
        },
      },
      jsx('span', { style: { color: office.dim, fontSize: 8 } }, '◢')
    ),
    ...COLUMNS.map((column, index) =>
      jsx(
        'div',
        {
          key: column,
          role: 'button',
          tabIndex: 0,
          'aria-label': `Select column ${column}`,
          onClick: () => selectColumn(index),
          style: () => ({
            width: cellWidth(),
            height: HEADER_HEIGHT,
            alignItems: 'center',
            justifyContent: 'center',
            borderColor: office.borderSoft,
            borderWidth: 1,
            backgroundColor:
              anchorCell().column === index ? ACCENT.tint : office.chrome,
          }),
        },
        jsx(
          'span',
          {
            style: () => ({
              fontSize: 10.5,
              color: anchorCell().column === index ? ACCENT.dark : office.muted,
              fontWeight: anchorCell().column === index ? 600 : 400,
            }),
          },
          column
        )
      )
    )
  )
}
