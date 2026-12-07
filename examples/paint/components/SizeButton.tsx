import { read } from '../lib/read'
import { term } from '../lib/theme'

export function SizeButton(props: {
  value: number | (() => number)
  active: () => boolean
  onSelect: () => void
}) {
  const value = read(props.value)
  return (
    <div
      id={`size-${value}`}
      role="button"
      tabIndex={0}
      aria-pressed={() => (read(props.active) ? 'true' : 'false')}
      onClick={() => props.onSelect()}
      style={() => ({
        width: 30,
        height: 26,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1,
        borderColor: read(props.active) ? term.accent : term.rule,
        backgroundColor: read(props.active) ? term.paper3 : term.paper2,
        borderRadius: 4,
      })}
    >
      <span style={{ fontSize: 10, color: term.ink }}>{String(value)}</span>
    </div>
  )
}
