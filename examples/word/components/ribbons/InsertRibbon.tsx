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
  insertRichCode,
  insertRichDivider,
  richLink,
  insertRichTable,
} from '../../lib/rich'

export function InsertRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: false,
    children: [
      jsx(RibbonGroup, {
        label: 'Tables',
        children: [
          jsx(BigCommand, {
            icon: 'table',
            label: 'Table',
            accent: ACCENT,
            onClick: insertRichTable,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Links & code',
        children: [
          jsx(SmallCommand, {
            icon: 'page',
            label: 'Link',
            accent: ACCENT,
            onClick: () => richLink('https://example.com'),
          }),
          jsx(SmallCommand, {
            icon: 'formula',
            label: 'Code block',
            accent: ACCENT,
            onClick: insertRichCode,
          }),
          jsx(SmallCommand, {
            icon: 'minus',
            label: 'Divider',
            accent: ACCENT,
            onClick: insertRichDivider,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Illustrations',
        children: [
          jsx(BigCommand, { icon: 'picture', label: 'Pictures', accent: ACCENT, disabled: true }),
          jsx(BigCommand, { icon: 'chart', label: 'Chart', accent: ACCENT, disabled: true }),
        ],
      }),
    ],
  })
}
