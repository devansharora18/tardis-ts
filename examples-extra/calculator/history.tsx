// History: the last 30 calculations, newest first. Click an entry to recall it.
import { jsx, ScrollView } from '@devansharora18/tardis-ts/scene'
import { office } from '../../examples/shared/office'
import { ACCENT, clearHistory, controlKey, history, recall } from './state'

export function HistoryPanel() {
  return jsx(
    'div',
    {
      style: {
        width: 300,
        minWidth: 300,
        padding: 10,
        gap: 6,
        backgroundColor: office.chrome,
        borderColor: office.borderSoft,
        borderWidth: 1,
      },
    },
    jsx(
      'div',
      { style: { flexDirection: 'row', alignItems: 'center' } },
      jsx(
        'span',
        { style: { fontSize: 11, fontWeight: 600, color: office.ink, flexGrow: 1 } },
        'History'
      ),
      jsx(
        'span',
        {
          role: 'button',
          tabIndex: 0,
          onClick: clearHistory,
          onKeyDown: controlKey(clearHistory),
          style: { fontSize: 9.5, color: ACCENT.main },
        },
        'Clear'
      )
    ),
    jsx(ScrollView, {
      height: 460,
      contentHeight: Math.max(80, history().length * 48 + 20),
      showScrollbar: true,
      children: [
        jsx(
          'div',
          { style: { gap: 5 } },
          ...history().map((entry) =>
            jsx(
              'div',
              {
                key: entry.id,
                role: 'button',
                tabIndex: 0,
                onClick: () => recall(entry),
                onKeyDown: controlKey(() => recall(entry)),
                style: {
                  padding: 7,
                  gap: 2,
                  backgroundColor: office.surface,
                  borderWidth: 1,
                  borderColor: office.borderSoft,
                  borderRadius: 2,
                },
              },
              jsx(
                'span',
                { style: { fontSize: 9.5, color: office.muted, whiteSpace: 'nowrap' } },
                entry.expression
              ),
              jsx(
                'span',
                { style: { fontSize: 13, color: office.ink, textAlign: 'right' } },
                entry.result
              )
            )
          ),
          history().length === 0
            ? jsx('span', { style: { fontSize: 10.5, color: office.dim } }, 'No calculations yet')
            : null
        ),
      ],
    }),
    jsx(
      'span',
      { style: { fontSize: 9, color: office.dim } },
      'Click an entry to recall the result'
    )
  )
}
