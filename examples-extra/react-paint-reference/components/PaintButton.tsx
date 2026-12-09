import { term } from '../../../examples/paint/lib/theme'

export function PaintButton(props: {
  id: string
  label: string
  width: number
  active?: boolean
  primary?: boolean
  onClick: () => void
}) {
  return (
    <button
      id={props.id}
      type="button"
      aria-pressed={props.active}
      onClick={props.onClick}
      style={{
        width: props.width,
        height: 26,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 0,
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: props.primary || props.active ? term.accent : term.rule,
        borderRadius: 6,
        backgroundColor: props.primary ? term.accent : props.active ? term.paper3 : term.paper2,
        color: props.primary ? term.accentInk : props.active ? term.accent : term.ink,
        fontSize: 11,
        fontWeight: 600,
        cursor: 'pointer',
      }}
    >
      {props.label}
    </button>
  )
}
