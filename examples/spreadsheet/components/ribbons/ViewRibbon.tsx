import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  setShowFormulaBar,
  setShowGridlines,
  setShowHeadings,
  setStatus,
  showFormulaBar,
  showGridlines,
  showHeadings,
} from '../../lib/store'
export function ViewRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={true}>
      <RibbonGroup label="Show">
        <BigCommand
          icon="grid"
          label="Gridlines"
          onClick={() => {
            setShowGridlines((value) => !value)
            setStatus(showGridlines() ? 'Gridlines shown' : 'Gridlines hidden')
          }}
          accent={ACCENT}
          active={() => showGridlines()}
        />
        <BigCommand
          icon="formula"
          label="Formula bar"
          onClick={() => {
            setShowFormulaBar((value) => !value)
            setStatus(showFormulaBar() ? 'Formula bar shown' : 'Formula bar hidden')
          }}
          accent={ACCENT}
          active={() => showFormulaBar()}
        />
        <BigCommand
          icon="table"
          label="Headings"
          onClick={() => {
            setShowHeadings((value) => !value)
            setStatus(showHeadings() ? 'Headings shown' : 'Headings hidden')
          }}
          accent={ACCENT}
          active={() => showHeadings()}
        />
      </RibbonGroup>
      <RibbonGroup label="Zoom">
        <SmallCommand
          icon="zoom"
          label="100%"
          onClick={() => setStatus('Zoom is fixed at 100% in this build')}
          accent={ACCENT}
        />
      </RibbonGroup>
    </Ribbon>
  )
}
