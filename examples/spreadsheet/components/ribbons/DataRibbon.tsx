import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { removeDuplicates, sortRange } from '../../lib/store'

export function DataRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Sort & filter">
        <BigCommand icon="sort" label="Sort A→Z" onClick={() => sortRange(1)} accent={ACCENT} />
        <BigCommand icon="sort" label="Sort Z→A" onClick={() => sortRange(-1)} accent={ACCENT} />
        <SmallCommand icon="filter" label="Filter" accent={ACCENT} disabled={true} />
      </RibbonGroup>
      <RibbonGroup label="Data tools">
        <BigCommand
          icon="table"
          label="Remove duplicates"
          onClick={removeDuplicates}
          accent={ACCENT}
        />
        <SmallCommand icon="grid" label="Text to columns" accent={ACCENT} disabled={true} />
      </RibbonGroup>
    </Ribbon>
  )
}
