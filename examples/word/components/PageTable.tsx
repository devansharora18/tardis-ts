import type { SceneNode } from '@devansharora18/tardis-ts/scene'
import { read } from '../../shared/read'
import { office } from '../../shared/office'
import { SERIF } from '../lib/model'

export function PageTable(props: { rows: string[][] }): SceneNode {
  const [head, ...body] = read(props.rows)
  if (!head) return <div />
  const cell = (value: string, header: boolean, key: string): SceneNode => (
    <div
      key={key}
      role="cell"
      style={{
        flexGrow: 1,
        paddingTop: 5,
        paddingBottom: 5,
        paddingLeft: 7,
        paddingRight: 7,
        borderWidth: 1,
        borderColor: office.borderSoft,
        backgroundColor: header ? office.chromeAlt : office.surface,
      }}
    >
      <span
        style={{
          fontFamily: SERIF,
          fontSize: 12.5,
          fontWeight: header ? 700 : 400,
          color: office.ink,
          lineHeight: 17,
        }}
      >
        {value}
      </span>
    </div>
  )
  return (
    <div
      role="table"
      aria-label="Document table"
      style={{ flexDirection: 'column', marginTop: 8, marginBottom: 12 }}
    >
      <div role="row" style={{ flexDirection: 'row' }}>
        {head.map((value, index) => cell(value, true, `h-${index}`))}
      </div>
      {body.map((row, rowIndex) => (
        <div key={rowIndex} role="row" style={{ flexDirection: 'row' }}>
          {row.map((value, index) => cell(value, false, `${rowIndex}-${index}`))}
        </div>
      ))}
    </div>
  )
}
