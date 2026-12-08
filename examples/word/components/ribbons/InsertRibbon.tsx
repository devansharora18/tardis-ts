import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
  office,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { insertAtCaret, insertBlock } from '../../lib/actions'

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
            onClick: () =>
              insertBlock(
                '| Column | Value | Notes |\n| --- | --- | --- |\n| Revenue | 0 | |\n| Margin | 0% | |'
              ),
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
            onClick: () => insertAtCaret('[link text](https://example.com)'),
          }),
          jsx(SmallCommand, {
            icon: 'formula',
            label: 'Code block',
            accent: ACCENT,
            onClick: () => insertBlock('```\ncode\n```'),
          }),
          jsx(SmallCommand, {
            icon: 'minus',
            label: 'Divider',
            accent: ACCENT,
            onClick: () => insertBlock('---'),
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
