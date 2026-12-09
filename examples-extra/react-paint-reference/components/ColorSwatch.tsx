import { term } from '../../../examples/paint/lib/theme'

export function ColorSwatch(props: {
  value: string
  active: boolean
  onSelect: () => void
}) {
  return (
    <button
      id={`color-${props.value.slice(1)}`}
      type="button"
      aria-label={`Color ${props.value}`}
      aria-pressed={props.active}
      onClick={props.onSelect}
      style={{
        width: 22,
        height: 22,
        padding: 0,
        borderRadius: 4,
        borderWidth: props.active ? 3 : 1,
        borderStyle: 'solid',
        borderColor: props.active ? term.accent : term.rule,
        backgroundColor: props.value,
        cursor: 'pointer',
      }}
    />
  )
}
