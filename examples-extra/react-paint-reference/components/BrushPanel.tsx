import { COLORS, HEIGHT, SIZES, WIDTH, type Tool } from '../../../examples/paint/lib/spec'
import { term } from '../../../examples/paint/lib/theme'
import { ColorSwatch } from './ColorSwatch'
import { SizeButton } from './SizeButton'

function Rule() {
  return <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
}

export function BrushPanel(props: {
  color: string
  size: number
  tool: Tool
  history: string
  onColor: (color: string) => void
  onSize: (size: number) => void
}) {
  return (
    <section
      id="brush-panel"
      style={{
        width: 208,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: term.paper2,
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: term.rule,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          height: 30,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 12,
          paddingRight: 12,
          backgroundColor: term.paper3,
          borderRadius: 8,
        }}
      >
        <span style={{ fontSize: 10, fontWeight: 600, color: term.muted }}>brush</span>
      </div>
      <Rule />
      <div
        style={{
          flexGrow: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          padding: 12,
        }}
      >
        <span style={{ fontSize: 10, color: term.dim }}>COLOR</span>
        <div style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {COLORS.map((value) => (
            <ColorSwatch
              key={value}
              value={value}
              active={props.tool === 'brush' && props.color === value}
              onSelect={() => props.onColor(value)}
            />
          ))}
        </div>
        <span style={{ fontSize: 10, color: term.dim }}>BRUSH SIZE</span>
        <div style={{ display: 'flex', flexDirection: 'row', gap: 4 }}>
          {SIZES.map((value) => (
            <SizeButton
              key={value}
              value={value}
              active={props.size === value}
              onSelect={() => props.onSize(value)}
            />
          ))}
        </div>
        <span style={{ fontSize: 10, color: term.dim }}>TOOL</span>
        <span id="tool-text" style={{ fontSize: 11, color: term.ink }}>
          {props.tool === 'eraser' ? 'Eraser' : 'Round brush'}
        </span>
        <span style={{ fontSize: 10, color: term.dim }}>CANVAS</span>
        <span id="canvas-info" style={{ fontSize: 11, color: term.ink }}>
          {WIDTH} × {HEIGHT} · RGBA
        </span>
        <span style={{ fontSize: 10, color: term.dim }}>HISTORY</span>
        <span id="history-text" style={{ fontSize: 11, color: term.ink }}>
          {props.history}
        </span>
        <div style={{ flexGrow: 1 }} />
        <span style={{ fontSize: 9.5, color: term.muted, lineHeight: '14px' }}>
          Drag on the canvas to paint. Export writes the current pixels as a PNG data URL.
        </span>
      </div>
    </section>
  )
}
