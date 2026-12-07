import { read } from '../lib/read'
import { term } from '../lib/theme'

export function ColorSwatch(props: {
  value: string | (() => string)
  active: () => boolean
  onSelect: () => void
}) {
  const value = read(props.value)
  return (
    <div
      id={`color-${value.slice(1)}`}
      role="button"
      tabIndex={0}
      aria-label={`Color ${value}`}
      aria-pressed={() => (read(props.active) ? 'true' : 'false')}
      onClick={() => props.onSelect()}
      style={() => ({
        width: 22,
        height: 22,
        borderRadius: 4,
        backgroundColor: value,
        borderWidth: read(props.active) ? 3 : 1,
        borderColor: read(props.active) ? term.accent : term.rule,
      })}
    />
  )
}
