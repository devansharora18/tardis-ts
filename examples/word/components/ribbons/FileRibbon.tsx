import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand, office } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { copyAll, exportDoc, newDoc, printDoc, save } from '../../lib/actions'

export function FileRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={false}>
      <RibbonGroup label="Document">
        <BigCommand icon="page" label="New" accent={ACCENT} onClick={newDoc} />
        <BigCommand icon="save" label="Save" accent={ACCENT} onClick={save} />
        <BigCommand icon="print" label="Print" accent={ACCENT} onClick={printDoc} />
      </RibbonGroup>
      <RibbonGroup label="Export">
        <BigCommand icon="table" label="Export .doc" accent={ACCENT} onClick={exportDoc} />
        <SmallCommand icon="copy" label="Copy all" accent={ACCENT} onClick={copyAll} />
      </RibbonGroup>
    </Ribbon>
  )
}
