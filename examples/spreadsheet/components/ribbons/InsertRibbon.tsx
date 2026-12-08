import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { addSheet, applyHeaderStyle } from '../../lib/store'

export function InsertRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: true,
    children: [
      jsx(RibbonGroup, {
        label: 'Tables',
        children: [
          jsx(BigCommand, { icon: 'table', label: 'Table', onClick: applyHeaderStyle, accent: ACCENT }),
          jsx(SmallCommand, { icon: 'plus', label: 'New sheet', onClick: addSheet, accent: ACCENT }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Illustrations',
        children: [
          jsx(BigCommand, { icon: 'chart', label: 'Chart', accent: ACCENT, disabled: true }),
          jsx(BigCommand, { icon: 'picture', label: 'Picture', accent: ACCENT, disabled: true }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Comments',
        children: [
          jsx(BigCommand, { icon: 'comment', label: 'Comment', accent: ACCENT, disabled: true }),
        ],
      }),
    ],
  })
}
