import { jsx, type SceneEvent, type SceneNode } from '@devansharora18/tardis-ts/scene'
import { read } from '../lib/read'
import { term } from '../lib/theme'
import { HEIGHT, WIDTH } from '../lib/spec'

export function PaintCanvas(props: {
  image: () => string
  canvasRef: { current: SceneNode | null }
  scale: () => number
  onDown: (event: SceneEvent) => void
  onMove: (event: SceneEvent) => void
  onUp: () => void
}): SceneNode {
  const web = typeof document !== 'undefined'
  const image = jsx(web ? 'canvas' : 'img', {
    id: 'paint-canvas',
    ...(web ? { role: 'img' } : { src: props.image, alt: 'Paint canvas' }),
    'aria-label': 'Paint canvas',
    draggable: false,
    onPointerDown: (event: SceneEvent) => props.onDown(event),
    onPointerMove: (event: SceneEvent) => props.onMove(event),
    onPointerUp: () => props.onUp(),
    style: () => ({
      width: Math.round(WIDTH * read(props.scale)),
      height: Math.round(HEIGHT * read(props.scale)),
      touchAction: 'none',
      userSelect: 'none',
    }),
  })
  read(props.canvasRef).current = image
  return jsx(
    'section',
    {
      id: 'paint-stage',
      style: {
        flexGrow: 1,
        minWidth: 0,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        backgroundColor: term.paper2,
        borderWidth: 1,
        borderColor: term.rule,
        borderRadius: 8,
      },
    },
    jsx(
      'div',
      {
        style: {
          backgroundColor: '#ffffff',
          borderWidth: 1,
          borderColor: '#333333',
        },
      },
      image
    )
  )
}
