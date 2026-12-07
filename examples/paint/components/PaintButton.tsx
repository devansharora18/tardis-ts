import { read } from '../lib/read'
import { term } from '../lib/theme'

export function PaintButton(props: {
  id: string
  label: string
  width: number
  active?: () => boolean
  primary?: boolean
  onClick: () => void
}) {
  const active = () => read(props.active) === true
  return (
    <div
      id={props.id}
      role="button"
      tabIndex={0}
      aria-pressed={props.active ? () => (active() ? 'true' : 'false') : undefined}
      onClick={() => props.onClick()}
      style={() => ({
        width: props.width,
        height: 26,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        paddingLeft: 10,
        paddingRight: 10,
        backgroundColor: props.primary ? term.accent : active() ? term.paper3 : term.paper2,
        borderWidth: 1,
        borderColor: props.primary || active() ? term.accent : term.rule,
        borderRadius: 6,
      })}
    >
      <span
        style={() => ({
          fontSize: 11,
          fontWeight: 600,
          color: props.primary ? term.accentInk : active() ? term.accent : term.ink,
        })}
      >
        {props.label}
      </span>
    </div>
  )
}
