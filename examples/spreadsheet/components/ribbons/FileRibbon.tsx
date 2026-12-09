import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  copySummary,
  exportCsv,
  newWorkbook,
  openWorkbook,
  printWorkbook,
  saveWorkbook,
} from '../../lib/store'
export function FileRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Workbook">
        <BigCommand icon="page" label="New" onClick={newWorkbook} accent={ACCENT} />
        <BigCommand icon="page" label="Open" onClick={openWorkbook} accent={ACCENT} />
        <BigCommand icon="save" label="Save" onClick={saveWorkbook} accent={ACCENT} />
      </RibbonGroup>
      <RibbonGroup label="Export">
        <BigCommand icon="table" label="Export CSV" onClick={exportCsv} accent={ACCENT} />
        <SmallCommand icon="copy" label="Copy summary" onClick={copySummary} accent={ACCENT} />
      </RibbonGroup>
      <RibbonGroup label="Print">
        <BigCommand icon="print" label="Print" onClick={printWorkbook} accent={ACCENT} />
      </RibbonGroup>
    </Ribbon>
  )
}
