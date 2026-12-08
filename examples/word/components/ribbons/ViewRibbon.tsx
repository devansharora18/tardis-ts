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
  navOpen,
  rulerOn,
  setNavOpen,
  setRulerOn,
  setSourceOpen,
  setStatus,
  sourceOpen,
} from '../../lib/store'

export function ViewRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: false,
    children: [
      jsx(RibbonGroup, {
        label: 'Show',
        children: [
          jsx(BigCommand, {
            icon: 'list',
            label: 'Navigation',
            accent: ACCENT,
            active: () => navOpen(),
            onClick: () => {
              const next = !navOpen()
              setNavOpen(next)
              setStatus(next ? 'Navigation shown' : 'Navigation closed')
            },
          }),
          jsx(BigCommand, {
            icon: 'page',
            label: 'Source',
            accent: ACCENT,
            active: () => sourceOpen(),
            onClick: () => {
              const next = !sourceOpen()
              setSourceOpen(next)
              setStatus(next ? 'Markdown source open' : 'Reading view')
            },
          }),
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
      jsx(RibbonGroup, {
        label: 'Window',
        children: [
          jsx(SmallCommand, {
            icon: 'grid',
            label: 'Focus mode',
            accent: ACCENT,
            onClick: () => {
              setNavOpen(false)
              setSourceOpen(false)
              setStatus('Focus mode — panes hidden')
            },
          }),
        ],
      }),
    ],
  })
}
