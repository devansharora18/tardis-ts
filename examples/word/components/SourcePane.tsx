import {
  dynamic,
  jsx,
  ScrollView,
  TextField,
  type SceneNode,
} from '@devansharora18/tardis-ts/scene'
import { office } from '../../shared/office'
import { update } from '../lib/actions'
import { ACCENT, MONO } from '../lib/model'
import {
  active,
  caret,
  setCaret,
  setSourceOpen,
  setStatus,
  sourceFieldHeight,
  sourceRef,
  sourceViewHeight,
  sourceWidth,
} from '../lib/store'

export function SourcePane(props: { full?: boolean }): SceneNode {
  const lineInfo = (): string => {
    const text = active().content
    const at = Math.min(caret(), text.length)
    const before = text.slice(0, at)
    const line = before.split('\n').length
    const column = at - before.lastIndexOf('\n')
    return `Ln ${line}, Col ${column}`
  }
  const field = jsx(TextField, {
    value: () => active().content,
    onChange: update,
    onCaretChange: setCaret,
    ariaLabel: 'Markdown source',
    multiline: true,
    rows: 1,
    height: () => sourceFieldHeight(),
    width: Math.max(240, sourceWidth() - 34),
    padding: 8,
    lineHeight: 19,
    fontSize: 12,
    fontFamily: MONO,
    backgroundColor: office.surface,
    color: office.ink,
    placeholderColor: office.dim,
    selectionColor: ACCENT.tint,
    caretColor: ACCENT.main,
    borderWidth: 1,
    borderColor: office.border,
    borderRadius: 0,
    tabInserts: true,
    autoIndent: true,
  })
  sourceRef.node = field
  return jsx(
    'div',
    {
      style: {
        width: props.full ? sourceWidth() : 344,
        minWidth: props.full ? 0 : 344,
        flexGrow: props.full ? 1 : 0,
        flexDirection: 'column',
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      {
        style: {
          height: 28,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingLeft: 10,
          paddingRight: 8,
          borderColor: office.borderSoft,
          borderWidth: 1,
        },
      },
      jsx(
        'span',
        { style: { fontSize: 10, fontWeight: 600, color: office.muted, flexGrow: 1 } },
        'MARKDOWN SOURCE'
      ),
      jsx(
        'span',
        {
          role: 'button',
          tabIndex: 0,
          'aria-label': 'Close source pane',
          onClick: () => {
            setSourceOpen(false)
            setStatus('Reading view')
          },
          style: { fontSize: 14, color: office.dim, padding: 3 },
        },
        '×'
      )
    ),
    jsx(ScrollView, {
      height: () => sourceViewHeight(),
      contentHeight: () => sourceFieldHeight() + 16,
      showScrollbar: true,
      children: [jsx('div', { style: { padding: 8 } }, field)],
    }),
    jsx(
      'div',
      {
        style: {
          height: 22,
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 10,
          paddingRight: 10,
          borderColor: office.borderSoft,
          borderWidth: 1,
        },
      },
      jsx(
        'span',
        { id: 'source-position', style: { fontSize: 9.5, color: office.muted, flexGrow: 1 } },
        dynamic(() => lineInfo())
      ),
      jsx('span', { style: { fontSize: 9.5, color: office.muted } }, 'Markdown')
    )
  )
}
