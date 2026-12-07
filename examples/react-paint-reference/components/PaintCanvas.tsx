import type { PointerEvent as ReactPointerEvent } from 'react'
import { VIEW_H, VIEW_W } from '../../paint/lib/spec'
import { term } from '../../paint/lib/theme'

export function PaintCanvas(props: {
  image: string
  onDown: (event: ReactPointerEvent<HTMLImageElement>) => void
  onMove: (event: ReactPointerEvent<HTMLImageElement>) => void
  onUp: () => void
}) {
  return (
    <section
      id="paint-stage"
      style={{
        flexGrow: 1,
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        backgroundColor: term.paper2,
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: term.rule,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          display: 'flex',
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderStyle: 'solid',
          borderColor: '#333333',
        }}
      >
        <img
          id="paint-canvas"
          src={props.image}
          alt="Paint canvas"
          aria-label="Paint canvas"
          draggable={false}
          onPointerDown={props.onDown}
          onPointerMove={props.onMove}
          onPointerUp={props.onUp}
          style={{ width: VIEW_W, height: VIEW_H, display: 'block', touchAction: 'none', userSelect: 'none' }}
        />
      </div>
    </section>
  )
}
