import { type SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand, office } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { navOpen, rulerOn, setNavOpen, setRulerOn, setStatus } from '../../lib/store'

export function ViewRibbon(): SceneNode {
  return (
    <Ribbon accent={ACCENT} wrap={false}>
      <RibbonGroup label="Show">
        <BigCommand
          icon="list"
          label="Navigation"
          accent={ACCENT}
          active={() => navOpen()}
          onClick={() => {
            const next = !navOpen()
            setNavOpen(next)
            setStatus(next ? 'Navigation shown' : 'Navigation closed')
          }}
        />
        <BigCommand
          icon="table"
          label="Ruler"
          accent={ACCENT}
          active={() => rulerOn()}
          onClick={() => {
            const next = !rulerOn()
            setRulerOn(next)
            setStatus(next ? 'Ruler shown' : 'Ruler hidden')
          }}
        />
      </RibbonGroup>
      <RibbonGroup label="Window">
        <SmallCommand
          icon="grid"
          label="Focus mode"
          accent={ACCENT}
          onClick={() => {
            setNavOpen(false)
            setStatus('Focus mode — panes hidden')
          }}
        />
      </RibbonGroup>
    </Ribbon>
  )
}
