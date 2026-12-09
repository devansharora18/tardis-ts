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
  copyAll,
  exportDoc,
  newDoc,
  printDoc,
  save,
} from '../../lib/actions'

export function FileRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: false,
    children: [
      jsx(RibbonGroup, {
        label: 'Document',
        children: [
          jsx(BigCommand, { icon: 'page', label: 'New', accent: ACCENT, onClick: newDoc }),
          jsx(BigCommand, { icon: 'save', label: 'Save', accent: ACCENT, onClick: save }),
          jsx(BigCommand, { icon: 'print', label: 'Print', accent: ACCENT, onClick: printDoc }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Export',
        children: [
          jsx(BigCommand, { icon: 'table', label: 'Export .doc', accent: ACCENT, onClick: exportDoc }),
          jsx(SmallCommand, { icon: 'copy', label: 'Copy all', accent: ACCENT, onClick: copyAll }),
        ],
      }),
    ],
  })
}
