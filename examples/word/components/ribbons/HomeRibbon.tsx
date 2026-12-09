import { dynamic, jsx, pasteClipboard, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
} from '../../../shared/office'
import { escapeHtml } from '../../lib/html'
import { ACCENT } from '../../lib/model'
import {
  insertRichHtml,
  richClear,
  richCommand,
  richFamily,
  richRedo,
  richSize,
  richUndo,
} from '../../lib/rich'
import { copyAll } from '../../lib/actions'
import {
  FONT_FAMILIES,
  FONT_SIZES,
  formatState,
} from '../../lib/store'
import { ColorSwatches } from '../ColorSwatches'

function nextSize(direction: -1 | 1): number {
  const current = formatState().size
  let index = 0
  for (let i = 0; i < FONT_SIZES.length; i += 1) {
    if (Math.abs(FONT_SIZES[i]! - current) < Math.abs(FONT_SIZES[index]! - current)) {
      index = i
    }
  }
  return FONT_SIZES[Math.min(FONT_SIZES.length - 1, Math.max(0, index + direction))]!
}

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
            accent: ACCENT,
            onClick: () => {
              const apply = (text: string): void => {
                insertRichHtml(escapeHtml(text).replace(/\n/g, '<br>'))
              }
              if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
                void navigator.clipboard.readText().then(apply)
              } else {
                pasteClipboard(apply)
              }
            },
          }),
          jsx(SmallCommand, {
            icon: 'copy',
            label: 'Copy all',
            accent: ACCENT,
            onClick: copyAll,
          }),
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
                accent: ACCENT,
                active: () => formatState().bold,
                onClick: () => richCommand('bold'),
              }),
              jsx(SmallCommand, {
                icon: 'italic',
                ariaLabel: 'Italic',
                accent: ACCENT,
                active: () => formatState().italic,
                onClick: () => richCommand('italic'),
              }),
              jsx(SmallCommand, {
                icon: 'underline',
                ariaLabel: 'Underline',
                accent: ACCENT,
                active: () => formatState().underline,
                onClick: () => richCommand('underline'),
              }),
              jsx(SmallCommand, {
                icon: 'close',
                ariaLabel: 'Clear formatting',
                accent: ACCENT,
                onClick: richClear,
              })
            ),
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1, alignItems: 'center' } },
              ...FONT_FAMILIES.map((font) =>
                jsx(SmallCommand, {
                  icon: 'font',
                  label: font.label,
                  accent: ACCENT,
                  active: () => formatState().family === font.value,
                  onClick: () => richFamily(font.value),
                  width: 50,
                })
              ),
              jsx(SmallCommand, {
                icon: 'minus',
                ariaLabel: 'Decrease font size',
                accent: ACCENT,
                onClick: () => richSize(nextSize(-1)),
              }),
              jsx(
                'div',
                {
                  style: {
                    width: 30,
                    height: 22,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#d2d0ce',
                    backgroundColor: '#ffffff',
                  },
                },
                jsx(
                  'span',
                  { id: 'word-font-size', style: { fontSize: 10.5 } },
                  dynamic(() => String(formatState().size))
                )
              ),
              jsx(SmallCommand, {
                icon: 'plus',
                ariaLabel: 'Increase font size',
                accent: ACCENT,
                onClick: () => richSize(nextSize(1)),
              })
            )
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Color',
        children: [jsx(ColorSwatches, {})],
      }),
      jsx(RibbonGroup, {
        label: 'Paragraph',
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
                accent: ACCENT,
                active: () => formatState().align === 'left',
                onClick: () => richCommand('justifyLeft'),
              }),
              jsx(SmallCommand, {
                icon: 'alignCenter',
                ariaLabel: 'Align center',
                accent: ACCENT,
                active: () => formatState().align === 'center',
                onClick: () => richCommand('justifyCenter'),
              }),
              jsx(SmallCommand, {
                icon: 'alignRight',
                ariaLabel: 'Align right',
                accent: ACCENT,
                active: () => formatState().align === 'right',
                onClick: () => richCommand('justifyRight'),
              })
            ),
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'list',
                ariaLabel: 'Bullets',
                accent: ACCENT,
                onClick: () => richCommand('insertUnorderedList'),
              }),
              jsx(SmallCommand, {
                icon: 'list',
                ariaLabel: 'Numbering',
                accent: ACCENT,
                onClick: () => richCommand('insertOrderedList'),
              }),
              jsx(SmallCommand, {
                icon: 'comment',
                ariaLabel: 'Quote',
                accent: ACCENT,
                onClick: () => richCommand('formatBlock', '<blockquote>'),
              })
            )
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Styles',
        children: [
          jsx(
            'div',
            { style: { flexDirection: 'column', gap: 1 } },
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'page',
                label: 'Normal',
                accent: ACCENT,
                onClick: () => richCommand('formatBlock', '<p>'),
                width: 66,
              }),
              jsx(SmallCommand, {
                icon: 'font',
                label: 'Title',
                accent: ACCENT,
                onClick: () => richCommand('formatBlock', '<h1>'),
                width: 58,
              })
            ),
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'font',
                label: 'Heading 1',
                accent: ACCENT,
                onClick: () => richCommand('formatBlock', '<h2>'),
                width: 78,
              }),
              jsx(SmallCommand, {
                icon: 'font',
                label: 'Heading 2',
                accent: ACCENT,
                onClick: () => richCommand('formatBlock', '<h3>'),
                width: 78,
              })
            )
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'History',
        children: [
          jsx(BigCommand, {
            icon: 'undo',
            label: 'Undo',
            accent: ACCENT,
            onClick: richUndo,
          }),
          jsx(BigCommand, {
            icon: 'redo',
            label: 'Redo',
            accent: ACCENT,
            onClick: richRedo,
          }),
        ],
      }),
    ],
  })
}
