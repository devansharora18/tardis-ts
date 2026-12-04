// Presentation only: parts read the signals directly and receive callbacks.
import { dynamic, jsx, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { office } from '../shared/office'
import { chooseStep, count, decrement, history, increment, reset, step, type Step } from './state'

const STEPS: Step[] = [1, 2, 3, 4, 5]

export function CounterCard(): SceneNode {
  return jsx(
    'div',
    {
      style: {
        width: 320,
        padding: 22,
        gap: 14,
        backgroundColor: office.surface,
        borderWidth: 1,
        borderColor: office.border,
      },
    },
    jsx('span', { style: { fontSize: 10, fontWeight: 600, color: office.muted } }, 'SIGNAL VALUE'),
    jsx(
      'span',
      { style: { fontSize: 64, fontWeight: 600, color: office.ink, textAlign: 'center' } },
      dynamic(() => String(count()))
    ),
    jsx(
      'div',
      { style: { flexDirection: 'row', gap: 6, justifyContent: 'center' } },
      ...STEPS.map((value) =>
        jsx(
          'div',
          {
            key: value,
            role: 'button',
            tabIndex: 0,
            'aria-label': `Step ${value}`,
            onClick: () => chooseStep(value),
            style: () => ({
              width: 34,
              height: 26,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: step() === value ? office.borderStrong : office.borderSoft,
              backgroundColor: step() === value ? office.hover : office.surface,
            }),
          },
          jsx('span', { style: { fontSize: 11, color: office.ink } }, String(value))
        )
      )
    ),
    jsx(
      'div',
      { style: { flexDirection: 'row', gap: 8 } },
      jsx(Button, { label: 'Decrement', onClick: decrement }),
      jsx(Button, { label: 'Reset', onClick: reset }),
      jsx(Button, { label: 'Increment', onClick: increment, strong: true })
    )
  )
}

function Button(props: { label: string; onClick: () => void; strong?: boolean }): SceneNode {
  return jsx(
    'div',
    {
      role: 'button',
      tabIndex: 0,
      onClick: props.onClick,
      style: {
        flexGrow: 1,
        height: 34,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: props.strong ? office.borderStrong : office.borderSoft,
        backgroundColor: props.strong ? office.hover : office.surface,
      },
    },
    jsx('span', { style: { fontSize: 12, color: office.ink } }, props.label)
  )
}

export function HistoryList(): SceneNode {
  return jsx(
    'div',
    { style: { width: 220, padding: 14, gap: 6, backgroundColor: office.chrome } },
    jsx('span', { style: { fontSize: 10, fontWeight: 600, color: office.muted } }, 'HISTORY'),
    dynamic(() =>
      history().length === 0
        ? jsx('span', { style: { fontSize: 10.5, color: office.dim } }, 'No values yet')
        : jsx(
            'div',
            { style: { gap: 4 } },
            ...history().map((value, index) =>
              jsx(
                'span',
                { key: index, style: { fontSize: 11, color: office.ink } },
                String(value)
              )
            )
          )
    )
  )
}
