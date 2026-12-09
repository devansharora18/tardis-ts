import type { SceneNode } from '@devansharora18/tardis-ts/scene'
import { BigCommand, Ribbon, RibbonGroup, SmallCommand } from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  blockVersion,
  margin,
  rulerOn,
  setMargin,
  setRulerOn,
  setSpacing,
  setBlockVersion,
  setStatus,
  spacing,
} from '../../lib/store'
export function LayoutRibbon(): SceneNode {
  const marginButton = (label: string, value: number): SceneNode => (
    <SmallCommand
      icon="page"
      label={label}
      accent={ACCENT}
      active={() => margin() === value}
      onClick={() => {
        setMargin(value)
        setBlockVersion(blockVersion() + 1)
        setStatus(`${label} margins`)
      }}
    />
  )
  const spacingButton = (label: string, value: number): SceneNode => (
    <SmallCommand
      icon="list"
      label={label}
      accent={ACCENT}
      active={() => spacing() === value}
      onClick={() => {
        setSpacing(value)
        setBlockVersion(blockVersion() + 1)
        setStatus(`${label} line spacing`)
      }}
    />
  )
  return (
    <Ribbon accent={ACCENT} wrap={false}>
      <RibbonGroup label="Page setup">
        {marginButton('Narrow', 34)}
        {marginButton('Normal', 64)}
        {marginButton('Wide', 90)}
      </RibbonGroup>
      <RibbonGroup label="Paragraph spacing">
        {spacingButton('1.0', 1)}
        {spacingButton('1.15', 1.15)}
        {spacingButton('1.5', 1.5)}
      </RibbonGroup>
      <RibbonGroup label="Show">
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
    </Ribbon>
  )
}
