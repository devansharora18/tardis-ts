import type { SceneEvent } from '@devansharora18/tardis-ts/scene'
import { term } from '../lib/theme'
import { VIEW_H, VIEW_W } from '../lib/spec'

export function PaintCanvas(props: {
  image: () => string
  onDown: (event: SceneEvent) => void
  onMove: (event: SceneEvent) => void
  onUp: () => void
}) {
  return (
    <section
      id="paint-stage"
      style={{
        flexGrow: 1,
        minWidth: 0,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        backgroundColor: term.paper2,
        borderWidth: 1,
        borderColor: term.rule,
        borderRadius: 8,
      }}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#333333',
        }}
      >
        <img
          id="paint-canvas"
          src={props.image}
          alt="Paint canvas"
          aria-label="Paint canvas"
          draggable={false}
          onPointerDown={(event: SceneEvent) => props.onDown(event)}
          onPointerMove={(event: SceneEvent) => props.onMove(event)}
          onPointerUp={() => props.onUp()}
          style={{ width: VIEW_W, height: VIEW_H, touchAction: 'none', userSelect: 'none' }}
        />
      </div>
    </section>
  )
}
