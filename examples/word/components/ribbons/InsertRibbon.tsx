import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand, office } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { insertRichCode, insertRichDivider, richLink, insertRichTable } from '../../lib/rich'

export function InsertRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={false}>
      <RibbonGroup label="Tables">
        <BigCommand icon="table" label="Table" accent={ACCENT} onClick={insertRichTable} />
      </RibbonGroup>
      <RibbonGroup label="Links & code">
        <SmallCommand
          icon="page"
          label="Link"
          accent={ACCENT}
          onClick={() => richLink('https://example.com')}
        />
        <SmallCommand icon="formula" label="Code block" accent={ACCENT} onClick={insertRichCode} />
        <SmallCommand icon="minus" label="Divider" accent={ACCENT} onClick={insertRichDivider} />
      </RibbonGroup>
      <RibbonGroup label="Illustrations">
        <BigCommand icon="picture" label="Pictures" accent={ACCENT} disabled={true} />
        <BigCommand icon="chart" label="Chart" accent={ACCENT} disabled={true} />
      </RibbonGroup>
    </Ribbon>
  )
}
