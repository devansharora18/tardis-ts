import { jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import {
  BigCommand,
  Ribbon,
  RibbonGroup,
  SmallCommand,
  office,
} from '../../../shared/office'
import { ACCENT } from '../../lib/model'
import { pasteClipboard } from '@devansharora18/tardis-ts/scene'
import {
  activeStyle,
  applyLinePrefix,
  copyAll,
  ensureSource,
  insertAtCaret,
  wrapAtCaret,
} from '../../lib/actions'
import {
  bodySize,
  setBodySize,
  setSourceOpen,
  setStatus,
  sourceOpen,
} from '../../lib/store'

export function HomeRibbon(): SceneNode {
  return jsx(Ribbon, {
    accent: ACCENT,
    children: [
      jsx(RibbonGroup, {
        label: 'Clipboard',
        children: [
          jsx(BigCommand, {
            icon: 'paste',
            label: 'Paste',
            accent: ACCENT,
            onClick: () =>
              pasteClipboard((text) => {
                insertAtCaret(text)
              }),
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
            { style: { flexDirection: 'column', gap: 2 } },
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1 } },
              jsx(SmallCommand, {
                icon: 'bold',
                onClick: () => wrapAtCaret('**', 'bold'),
                accent: ACCENT,
              }),
              jsx(SmallCommand, {
                icon: 'italic',
                onClick: () => wrapAtCaret('*', 'italic'),
                accent: ACCENT,
              }),
              jsx(SmallCommand, {
                icon: 'underline',
                onClick: () => {
                  if (!ensureSource()) return
                  insertAtCaret('<u>underline</u>')
                  setStatus('Replace the placeholder text')
                },
                accent: ACCENT,
              })
            ),
            jsx(
              'div',
              { style: { flexDirection: 'row', gap: 1, alignItems: 'center' } },
              jsx(SmallCommand, {
                icon: 'minus',
                onClick: () => setBodySize((value) => Math.max(12, value - 1)),
                accent: ACCENT,
              }),
              jsx(
                'div',
                {
                  style: {
                    width: 24,
                    height: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: office.border,
                    backgroundColor: office.surface,
                  },
                },
                jsx('span', { id: 'body-size', style: { fontSize: 10, color: office.ink } }, String(bodySize()))
              ),
              jsx(SmallCommand, {
                icon: 'plus',
                onClick: () => setBodySize((value) => Math.min(24, value + 1)),
                accent: ACCENT,
              })
            )
          ),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Styles',
        children: [
          jsx(SmallCommand, {
            icon: 'page',
            label: 'Normal',
            accent: ACCENT,
            onClick: () => applyLinePrefix(''),
            active: () => activeStyle() === 'normal',
            width: 66,
          }),
          jsx(SmallCommand, {
            icon: 'font',
            label: 'Title',
            accent: ACCENT,
            onClick: () => applyLinePrefix('# '),
            active: () => activeStyle() === 'h1',
            width: 58,
          }),
          jsx(SmallCommand, {
            icon: 'font',
            label: 'Heading 1',
            accent: ACCENT,
            onClick: () => applyLinePrefix('## '),
            active: () => activeStyle() === 'h2',
            width: 76,
          }),
          jsx(SmallCommand, {
            icon: 'font',
            label: 'Heading 2',
            accent: ACCENT,
            onClick: () => applyLinePrefix('### '),
            active: () => activeStyle() === 'h3',
            width: 76,
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Paragraph',
        children: [
          jsx(SmallCommand, {
            icon: 'list',
            label: 'Bullets',
            accent: ACCENT,
            onClick: () => applyLinePrefix('- '),
          }),
          jsx(SmallCommand, {
            icon: 'list',
            label: 'Numbering',
            accent: ACCENT,
            onClick: () => applyLinePrefix('1. '),
          }),
          jsx(SmallCommand, {
            icon: 'comment',
            label: 'Quote',
            accent: ACCENT,
            onClick: () => applyLinePrefix('> '),
          }),
        ],
      }),
      jsx(RibbonGroup, {
        label: 'Editing',
        children: [
          jsx(BigCommand, {
            icon: 'page',
            label: sourceOpen() ? 'Close source' : 'Edit source',
            accent: ACCENT,
            onClick: () => {
              const next = !sourceOpen()
              setSourceOpen(next)
              setStatus(next ? 'Markdown source open' : 'Reading view')
            },
            active: () => sourceOpen(),
          }),
        ],
      }),
    ],
  })
}
