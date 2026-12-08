import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import {
  activeFormat,
  addSheet,
  aggregate,
  align,
  applyFormat,
  applyHeaderStyle,
  applyTotalStyle,
  changeDecimals,
  clearRange,
  copyRange,
  cutRange,
  deleteSheet,
  pasteRange,
  redo,
  setNumber,
  setStatus,
  sheets,
  sortRange,
  toggleBold,
  toggleItalic,
  toggleUnderline,
  undo,
} from '../../lib/store'
import { FillSwatches } from '../FillSwatches'

export function HomeRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    wrap: true,
    children: [
      jsx(RibbonGroup, {
        label: 'Clipboard',
        children: [
          jsx(BigCommand, {
            icon: 'paste',
            label: 'Paste',
            onClick: pasteRange,
            accent: ACCENT,
          }),
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(SmallCommand, {
              icon: 'cut',
              label: 'Cut',
              onClick: cutRange,
              accent: ACCENT,
            }),
            jsx(SmallCommand, {
              icon: 'copy',
              label: 'Copy',
              onClick: copyRange,
              accent: ACCENT,
            })
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Font',
        children: [
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 3, alignItems: 'center' } },
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'bold',
                ariaLabel: 'Bold',
                onClick: toggleBold,
                accent: ACCENT,
                active: () => activeFormat().bold === true,
              }),
              jsx(SmallCommand, {
                icon: 'italic',
                ariaLabel: 'Italic',
                onClick: toggleItalic,
                accent: ACCENT,
                active: () => activeFormat().italic === true,
              }),
              jsx(SmallCommand, {
                icon: 'underline',
                ariaLabel: 'Underline',
                onClick: toggleUnderline,
                accent: ACCENT,
                active: () => activeFormat().underline === true,
              }),
              jsx(SmallCommand, {
                icon: 'fill',
                ariaLabel: 'Fill',
                onClick: () => applyFormat({ fill: ACCENT.tint }),
                accent: ACCENT,
                active: () => activeFormat().fill === ACCENT.tint,
              })
            ),
            jsx(FillSwatches, {})
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Alignment',
        children: [
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'alignLeft',
                ariaLabel: 'Align left',
                onClick: () => align('left'),
                accent: ACCENT,
                active: () => activeFormat().align === 'left',
              }),
              jsx(SmallCommand, {
                icon: 'alignCenter',
                ariaLabel: 'Align center',
                onClick: () => align('center'),
                accent: ACCENT,
                active: () => activeFormat().align === 'center',
              }),
              jsx(SmallCommand, {
                icon: 'alignRight',
                ariaLabel: 'Align right',
                onClick: () => align('right'),
                accent: ACCENT,
                active: () => activeFormat().align === 'right',
              })
            ),
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Number',
        children: [
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'currency',
                label: '$',
                onClick: () => setNumber('currency', 2),
                accent: ACCENT,
                active: () => activeFormat().number === 'currency',
              }),
              jsx(SmallCommand, {
                icon: 'percent',
                label: '%',
                onClick: () => setNumber('percent', 1),
                accent: ACCENT,
                active: () => activeFormat().number === 'percent',
              }),
              jsx(SmallCommand, {
                icon: 'decimal',
                label: ',',
                onClick: () => setNumber('number', 0),
                accent: ACCENT,
                active: () => activeFormat().number === 'number',
              })
            ),
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'plus',
                label: '.0',
                onClick: () => changeDecimals(1),
                accent: ACCENT,
              }),
              jsx(SmallCommand, {
                icon: 'minus',
                label: '.0',
                onClick: () => changeDecimals(-1),
                accent: ACCENT,
              })
            )
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Styles',
        children: [
          jsx(BigCommand, {
            icon: 'table',
            label: 'Header',
            onClick: applyHeaderStyle,
            accent: ACCENT,
          }),
          jsx(BigCommand, {
            icon: 'sum',
            label: 'Total',
            onClick: applyTotalStyle,
            accent: ACCENT,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Cells',
        children: [
          jsx(BigCommand, {
            icon: 'plus',
            label: 'New sheet',
            onClick: addSheet,
            accent: ACCENT,
          }),
          jsx(SmallCommand, {
            icon: 'minus',
            label: 'Delete sheet',
            onClick: deleteSheet,
            accent: ACCENT,
            disabled: () => sheets().length === 1,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Editing',
        children: [
          jsx(BigCommand, {
            icon: 'sum',
            label: 'AutoSum',
            onClick: () => aggregate('SUM'),
            accent: ACCENT,
          }),
          jsx(BigCommand, {
            icon: 'sort',
            label: 'Sort A→Z',
            onClick: () => sortRange(1),
            accent: ACCENT,
          }),
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(SmallCommand, {
              icon: 'close',
              label: 'Clear',
              onClick: clearRange,
              accent: ACCENT,
            }),

          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'History',
        children: [
          jsx(BigCommand, {
            icon: 'undo',
            label: 'Undo',
            onClick: undo,
            accent: ACCENT,
          }),
          jsx(BigCommand, {
            icon: 'redo',
            label: 'Redo',
            onClick: redo,
            accent: ACCENT,
          }),
        ],
      }),
    ],
  })
}
