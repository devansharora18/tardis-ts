// The display card: memory row, the running expression, the result, the keypad.
import { dynamic, jsx } from '@devansharora18/tardis-ts/scene'
import { office } from '../../examples/shared/office'
import { Keypad } from './keypad'
import { controlKey, expression, memory, memoryAction, result } from './state'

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

