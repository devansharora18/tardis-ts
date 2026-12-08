import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
  office,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { readingMinutes, wordCount } from '../../lib/markdown'
import { active, setStatus } from '../../lib/store'

export function ReviewRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: false,
    children: [
      jsx(RibbonGroup, {
        label: 'Proofing',
        children: [
          jsx(BigCommand, {
            icon: 'check',
            label: `${wordCount(active().content)} words`,
            accent: ACCENT,
            onClick: () => setStatus(`${wordCount(active().content)} words`),
          }),
          jsx(BigCommand, {
            icon: 'calendar',
            label: `${readingMinutes(active().content)} min read`,
            accent: ACCENT,
            onClick: () => setStatus(`${readingMinutes(active().content)} minute read`),
          }),
          jsx(SmallCommand, {
            icon: 'search',
            label: 'Spelling',
            accent: ACCENT,
            disabled: true,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Comments',
        children: [
          jsx(BigCommand, { icon: 'comment', label: 'New comment', accent: ACCENT, disabled: true }),
        ],
      }),
    ],
  })
}
