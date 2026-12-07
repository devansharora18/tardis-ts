import { TermLabel, TermPanel, term } from '../../shared/terminal'
import { read } from '../lib/read'
import { COLORS, HEIGHT, SIZES, WIDTH, type Tool } from '../lib/spec'
import { ColorSwatch } from './ColorSwatch'
import { SizeButton } from './SizeButton'

export function BrushPanel(props: {
  color: () => string
  size: () => number
  tool: () => Tool
  history: () => string
  onColor: (color: string) => void
  onSize: (size: number) => void
}) {
  return (
    <TermPanel id="brush-panel" title="brush" width={208}>
      <TermLabel>COLOR</TermLabel>
      <div style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        {COLORS.map((value) => (
          <ColorSwatch
            key={value}
            value={value}
            active={() => read(props.color) === value && read(props.tool) === 'brush'}
            onSelect={() => props.onColor(value)}
          />
        ))}
      </div>
      <TermLabel>BRUSH SIZE</TermLabel>
      <div style={{ flexDirection: 'row', gap: 4 }}>
        {SIZES.map((value) => (
          <SizeButton
            key={value}
            value={value}
            active={() => read(props.size) === value}
            onSelect={() => props.onSize(value)}
          />
        ))}
      </div>
      <TermLabel>TOOL</TermLabel>
      <span id="tool-text" style={{ fontSize: 11, color: term.ink }}>
        {read(props.tool) === 'eraser' ? 'Eraser' : 'Round brush'}
      </span>
      <TermLabel>CANVAS</TermLabel>
      <span id="canvas-info" style={{ fontSize: 11, color: term.ink }}>
        {WIDTH} × {HEIGHT} · RGBA
      </span>
      <TermLabel>HISTORY</TermLabel>
      <span id="history-text" style={{ fontSize: 11, color: term.ink }}>
        {read(props.history)}
      </span>
      <div style={{ flexGrow: 1 }} />
      <span style={{ fontSize: 9.5, color: term.muted, lineHeight: 14 }}>
        Drag on the canvas to paint. Export writes the current pixels as a PNG data URL.
      </span>
    </TermPanel>
  )
}
