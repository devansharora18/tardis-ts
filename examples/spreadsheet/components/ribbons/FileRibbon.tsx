import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  copySummary,
  exportCsv,
  newWorkbook,
  openWorkbook,
  printWorkbook,
  saveWorkbook,
} from '../../lib/store'

export function FileRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: true,
    children: [
      jsx(RibbonGroup, {
        label: 'Workbook',
        children: [
          jsx(BigCommand, { icon: 'page', label: 'New', onClick: newWorkbook, accent: ACCENT }),
          jsx(BigCommand, { icon: 'page', label: 'Open', onClick: openWorkbook, accent: ACCENT }),
          jsx(BigCommand, { icon: 'save', label: 'Save', onClick: saveWorkbook, accent: ACCENT }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Export',
        children: [
          jsx(BigCommand, { icon: 'table', label: 'Export CSV', onClick: exportCsv, accent: ACCENT }),
          jsx(SmallCommand, { icon: 'copy', label: 'Copy summary', onClick: copySummary, accent: ACCENT }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Print',
        children: [
          jsx(BigCommand, { icon: 'print', label: 'Print', onClick: printWorkbook, accent: ACCENT }),
        ],
      }),
    ],
  })
}
