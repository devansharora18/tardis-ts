import { term } from '../../../examples/paint/lib/theme'

export function SizeButton(props: {
  value: number
  active: boolean
  onSelect: () => void
}) {
  return (
    <button
      id={`size-${props.value}`}
      type="button"
      aria-pressed={props.active}
      onClick={props.onSelect}
      style={{
        width: 30,
        height: 26,
        padding: 0,
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: props.active ? term.accent : term.rule,
        borderRadius: 4,
        backgroundColor: props.active ? term.paper3 : term.paper2,
        color: term.ink,
        fontSize: 10,
        cursor: 'pointer',
      }}
    >
      {props.value}
    </button>
  )
}
