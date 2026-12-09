import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { addSheet, applyHeaderStyle } from '../../lib/store'

export function InsertRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Tables">
        <BigCommand icon="table" label="Table" onClick={applyHeaderStyle} accent={ACCENT} />
        <SmallCommand icon="plus" label="New sheet" onClick={addSheet} accent={ACCENT} />
      </RibbonGroup>
      <RibbonGroup label="Illustrations">
        <BigCommand icon="chart" label="Chart" accent={ACCENT} disabled={true} />
        <BigCommand icon="picture" label="Picture" accent={ACCENT} disabled={true} />
      </RibbonGroup>
      <RibbonGroup label="Comments">
        <BigCommand icon="comment" label="Comment" accent={ACCENT} disabled={true} />
      </RibbonGroup>
    </Ribbon>
  )
}
