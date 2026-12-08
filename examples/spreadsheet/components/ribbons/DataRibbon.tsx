import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { removeDuplicates, sortRange } from '../../lib/store'

export function DataRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: true,
    children: [
      jsx(RibbonGroup, {
        label: 'Sort & filter',
        children: [
          jsx(BigCommand, { icon: 'sort', label: 'Sort A→Z', onClick: () => sortRange(1), accent: ACCENT }),
          jsx(BigCommand, { icon: 'sort', label: 'Sort Z→A', onClick: () => sortRange(-1), accent: ACCENT }),
          jsx(SmallCommand, { icon: 'filter', label: 'Filter', accent: ACCENT, disabled: true }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Data tools',
        children: [
          jsx(BigCommand, {
            icon: 'table',
            label: 'Remove duplicates',
            onClick: removeDuplicates,
            accent: ACCENT,
          }),
          jsx(SmallCommand, {
            icon: 'grid',
            label: 'Text to columns',
            accent: ACCENT,
            disabled: true,
          }),
        ],
      }),
    ],
  })
}
