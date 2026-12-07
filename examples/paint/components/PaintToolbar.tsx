import { read } from '../lib/read'
import type { Tool } from '../lib/spec'
import { term } from '../lib/theme'
import { PaintButton } from './PaintButton'

export function PaintToolbar(props: {
  tool: () => Tool
  onTool: (tool: Tool) => void
  onUndo: () => void
  onRedo: () => void
  onClear: () => void
  onSave: () => void
}) {
  return (
    <div style={{ flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <PaintButton
        id="tool-brush"
        label="Brush"
        width={70}
        active={() => read(props.tool) === 'brush'}
        onClick={() => props.onTool('brush')}
      />
      <PaintButton
        id="tool-eraser"
        label="Eraser"
        width={74}
        active={() => read(props.tool) === 'eraser'}
        onClick={() => props.onTool('eraser')}
      />
      <div style={{ width: 1, height: 20, flexShrink: 0, backgroundColor: term.rule }} />
      <PaintButton id="undo" label="Undo" width={64} onClick={() => props.onUndo()} />
      <PaintButton id="redo" label="Redo" width={64} onClick={() => props.onRedo()} />
      <div style={{ flexGrow: 1 }} />
      <PaintButton id="clear" label="Clear" width={64} onClick={() => props.onClear()} />
      <PaintButton
        id="save"
        label="Save PNG"
        width={86}
        primary
        onClick={() => props.onSave()}
      />
    </div>
  )
}
