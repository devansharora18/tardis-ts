import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { SERIF } from '../lib/model'

export function PageTable(props: { rows: string[][] }): SceneNode {
  const [head, ...body] = props.rows
  if (!head) return jsx('div', {})
  const cell = (value: string, header: boolean, key: string): SceneNode =>
    jsx(
      'div',
      {
        key,
        role: 'cell',
        style: {
          flexGrow: 1,
          paddingTop: 5,
          paddingBottom: 5,
          paddingLeft: 7,
          paddingRight: 7,
          borderWidth: 1,
          borderColor: office.borderSoft,
          backgroundColor: header ? office.chromeAlt : office.surface,
        },
      },
      jsx(
        'span',
        {
          style: {
            fontFamily: SERIF,
            fontSize: 12.5,
            fontWeight: header ? 700 : 400,
            color: office.ink,
            lineHeight: 17,
          },
        },
        value
      )
    )
  return jsx(
    'div',
    {
      role: 'table',
      'aria-label': 'Document table',
      style: { flexDirection: 'column', marginTop: 8, marginBottom: 12 },
    },
    jsx(
      'div',
      { role: 'row', style: { flexDirection: 'row' } },
      ...head.map((value, index) => cell(value, true, `h-${index}`))
    ),
    ...body.map((row, rowIndex) =>
      jsx(
        'div',
        { key: rowIndex, role: 'row', style: { flexDirection: 'row' } },
        ...row.map((value, index) => cell(value, false, `${rowIndex}-${index}`))
      )
    )
  )
}

// The scroll view needs the page height before layout runs. Estimate it from
// the block typography; over-estimating leaves slack at the end, while
// under-estimating would make the last lines unreachable.
