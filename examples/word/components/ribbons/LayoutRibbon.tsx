import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
  office,
} from '../../../shared/office'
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
  const marginButton = (label: string, value: number): SceneNode =>
    jsx(SmallCommand, {
      icon: 'page',
      label,
      accent: ACCENT,
      active: () => margin() === value,
      onClick: () => {
        setMargin(value)
        setBlockVersion(blockVersion() + 1)
        setStatus(`${label} margins`)
      },
    })
  const spacingButton = (label: string, value: number): SceneNode =>
    jsx(SmallCommand, {
      icon: 'list',
      label,
      accent: ACCENT,
      active: () => spacing() === value,
      onClick: () => {
        setSpacing(value)
        setBlockVersion(blockVersion() + 1)
        setStatus(`${label} line spacing`)
      },
    })
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: false,
    children: [
      jsx(RibbonGroup, {
        label: 'Page setup',
        children: [
          marginButton('Narrow', 34),
          marginButton('Normal', 64),
          marginButton('Wide', 90),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Paragraph spacing',
        children: [
          spacingButton('1.0', 1),
          spacingButton('1.15', 1.15),
          spacingButton('1.5', 1.5),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Show',
        children: [
          jsx(BigCommand, {
            icon: 'table',
            label: 'Ruler',
            accent: ACCENT,
            active: () => rulerOn(),
            onClick: () => {
              const next = !rulerOn()
              setRulerOn(next)
              setStatus(next ? 'Ruler shown' : 'Ruler hidden')
            },
          }),
        ],
      }),
    ],
  })
}
