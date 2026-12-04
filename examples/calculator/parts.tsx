// Presentation: the keypad, the display card and the history panel. Each part
// reads signals from state.ts and calls its actions; none of them holds state.
import { dynamic, jsx, ScrollView } from '@devansharora18/tardis-ts/scene'
import { office } from '../shared/office'
import {
  ACCENT,
  clearHistory,
  controlKey,
  expression,
  history,
  mapped,
  memory,
  memoryAction,
  press,
  recall,
  result,
} from './state'

const KEYS: Array<Array<{ key: string; tone?: 'operator' | 'equal' | 'function' }>> = [
  [
    { key: 'C', tone: 'function' },
    { key: '⌫', tone: 'function' },
    { key: '±', tone: 'function' },
    { key: '÷', tone: 'operator' },
  ],
  [
    { key: '7' },
    { key: '8' },
    { key: '9' },
    { key: '×', tone: 'operator' },
  ],
  [
    { key: '4' },
    { key: '5' },
    { key: '6' },
    { key: '−', tone: 'operator' },
  ],
  [
    { key: '1' },
    { key: '2' },
    { key: '3' },
    { key: '+', tone: 'operator' },
  ],
  [
    { key: '0' },
    { key: '.' },
    { key: '%' },
    { key: '=', tone: 'equal' },
  ],
]

function Keypad() {
  return jsx(
    'div',
    { style: { flexDirection: 'column', gap: 5 } },
    ...KEYS.map((row, rowIndex) =>
      jsx(
        'div',
        { key: rowIndex, style: { flexDirection: 'row', gap: 5 } },
        ...row.map((entry) =>
          jsx(
            'div',
            {
              key: entry.key,
              role: 'button',
              tabIndex: 0,
              'aria-label': entry.key,
              onClick: () => press(mapped(entry.key)),
              onKeyDown: controlKey(() => press(mapped(entry.key))),
              style: {
                flexGrow: 1,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 3,
                backgroundColor:
                  entry.tone === 'equal'
                    ? ACCENT.main
                    : entry.tone === 'operator'
                      ? ACCENT.tint
                      : entry.tone === 'function'
                        ? office.chrome
                        : office.surface,
                borderWidth: 1,
                borderColor:
                  entry.tone === 'equal'
                    ? ACCENT.main
                    : entry.tone === 'operator'
                      ? ACCENT.main
                      : office.border,
              },
            },
            jsx(
              'span',
              {
                style: {
                  fontSize: 16,
                  color: entry.tone === 'equal' ? '#ffffff' : office.ink,
                },
              },
              entry.key
            )
          )
        )
      )
    )
  )
}

export function CalculatorCard() {
  return jsx(
    'div',
    {
      style: {
        width: 360,
        gap: 8,
        padding: 12,
        backgroundColor: office.surface,
        borderWidth: 1,
        borderColor: office.border,
        borderRadius: 6,
      },
    },
    jsx(
      'div',
      { style: { flexDirection: 'row', gap: 4 } },
      ...['MC', 'MR', 'M+', 'M−', 'MS'].map((label) =>
        jsx(
          'div',
          {
            key: label,
            role: 'button',
            tabIndex: 0,
            onClick: () => memoryAction(label),
            onKeyDown: controlKey(() => memoryAction(label)),
            style: {
              flexGrow: 1,
              height: 22,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 2,
              borderWidth: 1,
              borderColor: office.borderSoft,
            },
          },
          jsx('span', { style: { fontSize: 9.5, color: office.muted } }, label)
        )
      )
    ),
    jsx(
      'div',
      {
        style: {
          height: 108,
          paddingTop: 10,
          paddingBottom: 10,
          paddingLeft: 12,
          paddingRight: 12,
          gap: 4,
          backgroundColor: office.chromeAlt,
          borderWidth: 1,
          borderColor: office.borderSoft,
          borderRadius: 3,
        },
      },
      jsx(
        'div',
        { style: { flexDirection: 'row', alignItems: 'center', flexGrow: 1 } },
        jsx(
          'span',
          { style: { fontSize: 10.5, color: office.muted } },
          dynamic(() => (memory() === null ? '' : `M ${memory()}`))
        ),
        jsx('div', { style: { flexGrow: 1 } }),
        jsx(
          'span',
          { style: { fontSize: 10.5, color: office.muted } },
          dynamic(() => expression() || '')
        )
      ),
      jsx(
        'span',
        { style: { fontSize: 36, fontWeight: 600, color: office.ink, textAlign: 'right' } },
        dynamic(() => result())
      )
    ),
    jsx(Keypad, {}),
    jsx(
      'span',
      { style: { fontSize: 9, color: office.dim, textAlign: 'center' } },
      'Keyboard: digits and operators anywhere · Enter evaluates · Space presses the focused key'
    )
  )
}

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
