// The keypad: five rows of keys, each wired to press(). Enter evaluates and
// Space presses the focused key through controlKey().
import { jsx } from '@devansharora18/tardis-ts/scene'
import { office } from '../../examples/shared/office'
import { ACCENT, controlKey, mapped, press } from './state'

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

export function Keypad() {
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

